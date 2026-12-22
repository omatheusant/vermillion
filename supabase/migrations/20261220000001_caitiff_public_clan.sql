alter table public.character_details add column public_clan_id text references public.reference_clans(id);
alter table public.character_details add column suspect_sect text check (length(suspect_sect) between 1 and 200);

create or replace view public_characters as
select
  c.id,
  c.owner_id,
  c.slug,
  c.public_share_token,
  c.name,
  case when c.lineage = 'caitiff' then d.public_clan_id else c.clan_id end as clan_id,
  case when c.lineage = 'caitiff' and d.public_clan_id is not null then 'clan'::character_lineage else c.lineage end as lineage,
  c.visibility,
  c.status,
  c.created_at,
  d.social_name,
  d.apparent_age,
  d.nationality,
  d.occupation,
  d.concept,
  d.ambition,
  d.desire,
  d.appearance,
  d.personality,
  case when exists (
    select 1 from chronicle_memberships m
    where m.chronicle_id = c.chronicle_id and m.user_id = auth.uid()
  ) then nullif(btrim(d.public_story),'') end as public_story
from characters c
join character_details d on d.character_id = c.id
where c.visibility = 'public' and c.status = 'published';

-- Consultas diretas não podem revelar a linhagem real, nem pelo filtro de linhas.
alter policy characters_select on characters using (
  owner_id = auth.uid() or is_chronicle_staff(chronicle_id)
);
alter policy media_assets_select on media_assets using (
  owner_id = auth.uid()
  or (character_id is not null and is_character_owner_or_staff(character_id))
  or exists (select 1 from public_characters c where c.id = media_assets.character_id)
);
alter policy media_storage_select_portrait on storage.objects using (
  bucket_id = 'media' and exists (
    select 1 from public.media_assets ma
    where ma.storage_path = storage.objects.name and ma.kind = 'portrait'
      and (public.is_character_owner_or_staff(ma.character_id)
        or exists (select 1 from public.public_characters c where c.id = ma.character_id))
  )
);

drop function save_character_lineage(uuid,integer,character_lineage,text,text,date,character_sect,date,smallint);
create or replace function save_character_lineage(
  p_character_id uuid,
  p_expected_version integer,
  p_lineage character_lineage,
  p_clan_id text default null,
  p_sire_name text default null,
  p_embrace_date date default null,
  p_sect character_sect default null,
  p_birth_date date default null,
  p_embrace_age smallint default null,
  p_public_clan_id text default null,
  p_suspect_sect text default null
)
returns characters
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_character characters;
  v_clan_changed boolean;
  cfg jsonb;
  reference_date date;
begin
  v_character := check_character_version(p_character_id, p_expected_version);

  if p_lineage <> 'clan' and p_clan_id is not null then
    raise exception 'Caitiff e Sangue-Ralo não têm clan_id.' using errcode = 'P0001';
  end if;
  select settings into cfg from chronicles where id = v_character.chronicle_id;
  if p_public_clan_id is not null and (
    p_lineage <> 'caitiff' or (
      jsonb_typeof(cfg->'clans_enabled') = 'array' and not (cfg->'clans_enabled' ? p_public_clan_id)
      and not exists (select from character_details where character_id=p_character_id and public_clan_id=p_public_clan_id)
    )
  ) then raise exception 'Clã público inválido.'; end if;
  reference_date := (cfg->>'reference_date')::date;
  if (reference_date is not null and p_embrace_date > reference_date)
    or (reference_date is null and extract(year from p_embrace_date) > 2026)
    or p_birth_date > p_embrace_date or not isfinite(p_birth_date) or not isfinite(p_embrace_date)
    or p_birth_date < date '0001-01-01' or p_embrace_date < date '0001-01-01' then
    raise exception 'Datas incompatíveis com a crônica.';
  end if;
  if p_embrace_age <> extract(year from age(p_embrace_date,p_birth_date)) then
    raise exception 'A idade declarada diverge das datas.';
  end if;
  if p_sect is distinct from v_character.sect and p_sect is not null and (
    (jsonb_typeof(cfg->'sects_enabled') = 'array' and not (cfg->'sects_enabled' ? p_sect::text))
    or (p_sect = 'sabbat' and coalesce(cfg->>'sabbat_players','false') <> 'true')
  ) then raise exception 'Seita restrita pela narração.'; end if;
  if p_clan_id is distinct from v_character.clan_id and
     ((p_clan_id is null and p_lineage = 'clan') or
      (p_clan_id is not null and jsonb_typeof(cfg->'clans_enabled') = 'array'
       and not (cfg->'clans_enabled' ? p_clan_id))) then
    raise exception 'Escolha um clã permitido pela crônica.';
  end if;

  v_clan_changed := (v_character.lineage, v_character.clan_id) is distinct from (p_lineage, p_clan_id);

  update characters
    set lineage = p_lineage,
        clan_id = p_clan_id,
        sect = p_sect,
        version = version + 1,
        creation_step = greatest(creation_step, 2)
  where id = p_character_id
  returning * into v_character;

  update character_details
    set public_clan_id = p_public_clan_id,
        suspect_sect = case when p_lineage='caitiff' then nullif(trim(p_suspect_sect),'') end,
        sire_name = p_sire_name, embrace_date = p_embrace_date,
        birth_date = p_birth_date, embrace_age = p_embrace_age
  where character_id = p_character_id;

  if v_clan_changed and exists (select from character_details where character_id=p_character_id and creation_review) then
    raise exception 'Confira primeiro a distribuição antiga na etapa 5 antes de mudar de linhagem.';
  end if;
  if v_clan_changed then
    -- A nota livre de Alquimia continua privada mesmo fora da linhagem.
    if v_character.lineage <> 'thin_blood' then
      update character_details d set private_notes = concat_ws(E'\n',nullif(d.private_notes,''),'Alquimia · '||di.notes)
        from character_disciplines di where di.character_id=p_character_id and di.discipline_id='thin_blood_alchemy'
          and d.character_id=p_character_id and nullif(trim(di.notes),'') is not null;
    end if;
    delete from character_disciplines where character_id = p_character_id
      and source <> 'out_of_clan' and (
        p_lineage = 'thin_blood' or discipline_id = 'thin_blood_alchemy'
        or (p_lineage = 'clan' and not exists (
          select 1 from reference_clans r where r.id = p_clan_id and discipline_id = any(r.disciplines)
        )));
    update character_disciplines set source = p_lineage::text::character_discipline_source
      where character_id = p_character_id and source in ('clan','caitiff');
  end if;

  return v_character;
end;
$$;
revoke execute on function save_character_lineage(uuid,integer,character_lineage,text,text,date,character_sect,date,smallint,text,text) from public, anon;
grant execute on function save_character_lineage(uuid,integer,character_lineage,text,text,date,character_sect,date,smallint,text,text) to authenticated;

-- Metadados mínimos dos perfis do Darkgram para qualquer membro: se o
-- personagem virou memorial (arquivado) e o clã. A RLS de `characters`
-- não deixa um jogador ler o personagem de outro — aqui só saem esses
-- dois campos, nunca a ficha.

create or replace function darkgram_profile_meta(p_profile_ids uuid[])
returns table (profile_id uuid, memorial boolean, clan_id text)
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select sp.id, coalesce(c.status = 'archived', false),
    case when c.lineage = 'caitiff' then coalesce(d.public_clan_id, 'caitiff') else c.clan_id end
  from social_profiles sp
  left join characters c on c.id = sp.character_id
  left join character_details d on d.character_id = c.id
  where sp.id = any(p_profile_ids)
    and is_chronicle_member(sp.chronicle_id);
$$;

grant execute on function darkgram_profile_meta(uuid[]) to authenticated;
