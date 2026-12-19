-- Os bônus são projeções. As tabelas de pontos continuam guardando a base.
alter table character_details
  add column birth_date date,
  add column embrace_age smallint check (embrace_age between 0 and 9999),
  add column public_story text,
  add column creation_choices jsonb,
  add column creation_review boolean not null default false,
  add constraint birth_before_embrace check (birth_date <= embrace_date);
alter table character_specializations add column origin text
  check (origin in ('skill','free','xp'));

-- O editor antigo marcava especializações como pagas sem lançar XP.
-- Só entradas com despesa comprovada podem ser classificadas como compra antiga.
update character_specializations s set origin='xp'
where not is_free and exists (
  select from xp_ledger x where x.character_id=s.character_id and x.delta<0
    and x.applied_at is not null and x.category in ('specialization','specialty')
    and lower(x.reason) = lower(s.label)
);
update character_details d set creation_review = true
  where exists (select from character_disciplines where character_id=d.character_id)
     or exists (select from character_skills where character_id=d.character_id)
     or exists (select from character_advantages where character_id=d.character_id and source='predator_type');
alter table character_advantages drop constraint character_advantages_dots_check,
  add check (dots between 0 and 5);
alter table character_flaws drop constraint character_flaws_dots_check,
  add check (dots between 0 and 5);

-- A base de Humanidade é fixada na criação. Mudanças de configuração não reescrevem históricos.
create function initialize_creation_tracks() returns trigger language plpgsql
  set search_path = public, pg_temp as $$
declare initial_humanity int;
begin
  select (ch.settings #>> '{starting_budget,humanity}')::int into initial_humanity
    from characters pc join chronicles ch on ch.id=pc.chronicle_id where pc.id=new.character_id;
  if initial_humanity between 0 and 10 then new.humanity := initial_humanity; end if;
  return new;
end;
$$;
create trigger creation_tracks before insert on character_tracks
  for each row execute function initialize_creation_tracks();

-- A view é a única projeção narrativa pública. Só membros recebem o resumo.
create or replace view public_characters as
select
  c.id,
  c.owner_id,
  c.slug,
  c.public_share_token,
  c.name,
  c.clan_id,
  c.lineage,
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

-- Escritas em tabelas filhas também precisam passar pela trava e versão da ficha.
revoke update on characters from public, anon, authenticated;
revoke insert, update, delete on character_details, character_attributes, character_skills,
  character_specializations, character_disciplines, character_powers, character_advantages,
  character_flaws, character_convictions, character_touchstones, character_tracks
  from public, anon, authenticated;
revoke execute on function build_character_snapshot(uuid), check_character_version(uuid,integer),
  save_character_skills(uuid,integer,text,jsonb,jsonb), save_character_disciplines(uuid,integer,jsonb),
  submit_character_for_review(uuid) from public, anon, authenticated;
revoke execute on function export_character_json(uuid) from public, anon;
grant execute on function export_character_json(uuid) to authenticated;

create or replace function check_character_version(p_character_id uuid, p_expected_version integer)
returns characters
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_character characters;
begin
  select * into v_character from characters where id = p_character_id for update;

  if not found then
    raise exception 'Personagem não encontrado.' using errcode = 'P0002';
  end if;

  if v_character.owner_id is distinct from auth.uid() or v_character.status not in ('draft','changes_requested') then
    raise exception 'Apenas o dono pode editar este personagem.' using errcode = '42501';
  end if;

  if v_character.version is distinct from p_expected_version then
    raise exception 'Esta etapa foi salva em outro lugar enquanto você editava. Recarregue antes de continuar.'
      using errcode = 'P0003';
  end if;

  return v_character;
end;
$$;

-- Não atribuir um novo trio ao visualizar um cartão. Preservar Disciplinas comuns.
drop function save_character_lineage(uuid, integer, character_lineage, text, text, date, character_sect);
create or replace function save_character_lineage(
  p_character_id uuid,
  p_expected_version integer,
  p_lineage character_lineage,
  p_clan_id text default null,
  p_sire_name text default null,
  p_embrace_date date default null,
  p_sect character_sect default null,
  p_birth_date date default null,
  p_embrace_age smallint default null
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
    set sire_name = p_sire_name, embrace_date = p_embrace_date,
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

drop function save_character_story(uuid,integer,text,text,text,text,text,text,text,text,text);
create or replace function save_character_story(
  p_character_id uuid,
  p_expected_version integer,
  p_appearance text default null,
  p_personality text default null,
  p_human_history text default null,
  p_embrace_account text default null,
  p_after_embrace text default null,
  p_haven_notes text default null,
  p_relationships text default null,
  p_possessions text default null,
  p_private_notes text default null,
  p_public_story text default null
)
returns characters
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_character characters;
begin
  v_character := check_character_version(p_character_id, p_expected_version);

  update characters
    set version = version + 1, creation_step = greatest(creation_step, 8)
  where id = p_character_id
  returning * into v_character;

  update character_details
    set public_story = nullif(trim(p_public_story),''), appearance = p_appearance,
        personality = p_personality,
        human_history = p_human_history,
        embrace_account = p_embrace_account,
        after_embrace = p_after_embrace,
        haven_notes = p_haven_notes,
        relationships = p_relationships,
        possessions = p_possessions,
        private_notes = p_private_notes
  where character_id = p_character_id;

  return v_character;
end;

$$;

-- Duas alterações permitidas após aprovação sem reabrir a mecânica.
create function update_character_profile(p_character_id uuid, p_expected_version int, p_occupation text, p_public_story text)
returns integer language plpgsql security definer set search_path = public, pg_temp as $$
declare next_version int;
begin
  perform set_config('vermillion.via_rpc','on',true);
  update characters set version = version + 1
    where id = p_character_id and owner_id = auth.uid() and version = p_expected_version
      and status in ('approved','published') returning version into next_version;
  if not found then raise exception 'Ficha indisponível ou alterada. Recarregue.'; end if;
  update character_details set occupation = p_occupation, public_story = nullif(trim(p_public_story),'')
    where character_id = p_character_id;
  return next_version;
end;
$$;

create or replace function save_character_advantages(
  p_character_id uuid,
  p_expected_version integer,
  p_merits jsonb,
  p_flaws jsonb
)
returns characters
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_character characters;
begin
  v_character := check_character_version(p_character_id, p_expected_version);

  if exists (
    select 1 from (
      select item, item->>'kind' expected from jsonb_array_elements(p_merits) item
      union all select item, 'flaw' from jsonb_array_elements(p_flaws) item
    ) rows_to_save
    left join reference_advantages a on a.id = nullif(item->>'ref_id','')::uuid
    where (item->>'source') is distinct from 'base_budget'
      or (a.id is null and (item->>'dots')::int < 1)
      or (a.id is not null and ((item->>'dots')::int not between a.dots_min and a.dots_max
        or a.kind::text is distinct from expected
        or a.lineage_restriction <> v_character.lineage::text))
  ) then raise exception 'Vantagem ou Defeito inválido.'; end if;
  delete from character_advantages where character_id = p_character_id and source = 'base_budget';
  delete from character_flaws where character_id = p_character_id and source = 'base_budget';

  insert into character_advantages (character_id, kind, ref_id, custom_label, dots, source)
  select
    p_character_id,
    (item->>'kind')::text,
    nullif(item->>'ref_id', '')::uuid,
    nullif(item->>'custom_label', ''),
    (item->>'dots')::smallint,
    'base_budget'
  from jsonb_array_elements(p_merits) as item;

  insert into character_flaws (character_id, ref_id, custom_label, dots, source)
  select
    p_character_id,
    nullif(item->>'ref_id', '')::uuid,
    nullif(item->>'custom_label', ''),
    (item->>'dots')::smallint,
    'base_budget'
  from jsonb_array_elements(p_flaws) as item;

  update characters
    set version = version + 1, creation_step = greatest(creation_step, 6)
  where id = p_character_id
  returning * into v_character;

  return v_character;
end;
$$;

-- Somente as Server Actions validadas podem gravar escolhas estruturadas e enviar.
-- p_owner vem da sessão autenticada. A versão cobre a leitura usada na validação.
create function commit_character_creation(p_character_id uuid, p_owner uuid,
  p_version integer, p_step integer, p_input jsonb)
returns integer language plpgsql security definer set search_path = public, pg_temp as $$
declare
  pc characters;
  purchase jsonb;
  cost int;
  balance int;
  cfg jsonb;
begin
  select * into pc from characters where id=p_character_id for update;
  if not found or pc.owner_id is distinct from p_owner or pc.status not in ('draft','changes_requested') then
    raise exception 'Ficha indisponível.' using errcode='42501';
  end if;
  if pc.version is distinct from p_version then raise exception 'Versão desatualizada.' using errcode='P0003'; end if;
  select settings into cfg from chronicles where id=pc.chronicle_id for share;
  if not exists (select from chronicle_memberships where chronicle_id=pc.chronicle_id and user_id=p_owner) then
    raise exception 'Sem acesso à crônica.';
  end if;
  if p_step=4 then
    delete from character_skills where character_id=pc.id;
    insert into character_skills(character_id,skill_id,value)
      select pc.id,item->>'skillId',(item->>'value')::int from jsonb_array_elements(p_input->'skills') item
      where (item->>'value')::int>0;
    -- Não apagar especializações compradas anteriormente, inclusive no reenvio.
    delete from character_specializations where character_id=pc.id and origin is distinct from 'xp';
    insert into character_specializations(character_id,skill_id,label,is_free,origin)
      select pc.id,item->>'skillId',item->>'label',true,item->>'origin'
      from jsonb_array_elements(p_input->'specs') item where item->>'origin' in ('skill','free');
    select coalesce(sum(delta),0) into balance from xp_ledger where character_id=pc.id
      and (applied_at is not null or delta<0);
    for purchase in select item from jsonb_array_elements(p_input->'specs') item where item->>'origin'='xp'
    loop
      if exists (select from character_specializations where character_id=pc.id
        and skill_id=purchase->>'skillId' and lower(trim(label))=lower(trim(purchase->>'label'))) then
        raise exception 'Especialização já concedida.';
      end if;
      cost := 3;
      if balance < cost then raise exception 'Saldo insuficiente para especialização (3 XP).'; end if;
      balance := balance-cost;
      insert into xp_ledger(character_id,delta,reason,category,created_by)
        values(pc.id,-cost,'Especialização · '||(purchase->>'label'),'creation_specialty',p_owner);
      insert into character_specializations(character_id,skill_id,label,is_free,origin)
        values(pc.id,purchase->>'skillId',purchase->>'label',false,'xp');
    end loop;
    update characters set skill_preset=p_input->>'preset' where id=pc.id;
  elsif p_step=5 then
    if exists (select from character_details where character_id=pc.id and creation_review)
       and p_input->>'reviewed' is distinct from 'true' then raise exception 'Confira os totais antigos.'; end if;
    delete from character_disciplines where character_id=pc.id and source <> 'out_of_clan';
    insert into character_disciplines(character_id,discipline_id,value,source,notes)
      select pc.id,item->>'disciplineId',(item->>'value')::int,pc.lineage::text::character_discipline_source,item->>'notes'
      from jsonb_array_elements(p_input->'picks') item;
    update character_details set creation_choices=p_input->'choices', creation_review=false where character_id=pc.id;
  elsif p_step=9 then
    if pc.lineage='clan' and (pc.clan_id is null or
       (jsonb_typeof(cfg->'clans_enabled')='array' and not (cfg->'clans_enabled' ? pc.clan_id))) then
      raise exception 'Clã indisponível.';
    end if;
    if pc.sect is not null and jsonb_typeof(cfg->'sects_enabled')='array' and not (cfg->'sects_enabled' ? pc.sect::text) then
      raise exception 'Seita indisponível.';
    end if;
    if pc.sect='sabbat' and coalesce(cfg->>'sabbat_players','false') <> 'true' then
      raise exception 'Sabá restrito pela narração.';
    end if;
    perform set_config('vermillion.via_rpc','on',true);
    update characters set status='submitted' where id=pc.id;
    insert into review_events(character_id,reviewer_id,action) values(pc.id,p_owner,'submitted');
    return pc.version;
  else raise exception 'Etapa inválida.';
  end if;
  update characters set version=version+1, creation_step=greatest(creation_step,p_step) where id=pc.id;
  return pc.version+1;
end;
$$;
revoke execute on function commit_character_creation(uuid,uuid,int,int,jsonb) from public, anon, authenticated;
grant execute on function commit_character_creation(uuid,uuid,int,int,jsonb) to service_role;

-- A aprovação da ficha aprova as reservas de XP na mesma transação (ADR 0007).
create function approve_creation_costs() returns trigger language plpgsql security definer
  set search_path = public, pg_temp as $$
begin
  update xp_ledger set approved_by=auth.uid(), applied_at=now()
    where character_id=new.id and category='creation_specialty' and applied_at is null;
  return new;
end;
$$;
create trigger apply_creation_costs after update of status on characters for each row
  when (old.status='submitted' and new.status in ('approved','published')) execute function approve_creation_costs();

-- Grants explícitos mesmo em projetos com privilégios padrão restritos.
grant execute on function save_character_lineage(uuid,integer,character_lineage,text,text,date,character_sect,date,smallint),
  save_character_story(uuid,integer,text,text,text,text,text,text,text,text,text,text),
  update_character_profile(uuid,integer,text,text) to authenticated;
