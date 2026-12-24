-- A window belongs to one character. Never use a role from user_metadata.
alter table public.characters add column edit_window uuid;
alter table public.character_details
  add column generation smallint check (generation between 1 and 16),
  add column resonance text check (length(resonance)<=160),
  add column distinguishing_features text check (length(distinguishing_features)<=2000);

-- Preserve pending requests made before the rollout.
update public.characters set edit_window=gen_random_uuid() where status='changes_requested';

revoke insert,update,delete,truncate on public.characters,public.character_details,
  public.character_attributes,public.character_skills,public.character_disciplines,
  public.character_advantages,public.character_flaws,public.character_powers,
  public.character_specializations,public.character_touchstones,public.character_convictions,
  public.character_tracks,public.xp_ledger from public,anon,authenticated;

-- A referenced portrait cannot be removed independently of the wizard.
alter policy media_assets_delete on public.media_assets using (owner_id=auth.uid() and kind<>'portrait');
alter policy media_storage_delete_own on storage.objects using (
  bucket_id='media' and (storage.foldername(name))[1]=auth.uid()::text
  and not exists (select from public.media_assets m where m.storage_path=objects.name and m.kind='portrait')
);

create function vm_private.sheet_admin(cid uuid) returns boolean language sql stable security definer
set search_path=pg_catalog as $$
  select exists(select from public.chronicle_memberships
    where chronicle_id=cid and user_id=auth.uid() and role='admin')
$$;

create function vm_private.sheet_transition() returns trigger language plpgsql security definer
set search_path=pg_catalog as $$
begin
  if new.status='changes_requested' then
    if not vm_private.sheet_admin(old.chronicle_id) then raise insufficient_privilege; end if;
    new.edit_window:=gen_random_uuid();

  else
    new.edit_window:=null;
  end if;
  new.version:=old.version+1;
  return new;
end $$;
create trigger sheet_transition before update of status on public.characters
for each row when (new.status is distinct from old.status) execute function vm_private.sheet_transition();

create function public.set_sheet_editing(p_id uuid,p_version int,p_open boolean,p_reason text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare pc public.characters;
begin
  select * into pc from public.characters where id=p_id for update;
  if not found or not vm_private.sheet_admin(pc.chronicle_id) or
    pc.status not in ('submitted','approved','published','changes_requested') then
    raise insufficient_privilege;
  end if;
  if p_version is distinct from pc.version or p_open is null or p_open=(pc.edit_window is not null) then
    raise exception 'A ficha mudou. Recarregue para conferir a versão atual.' using errcode='P0003';
  end if;
  if p_open and coalesce(length(trim(p_reason)),0) not between 1 and 500 then
    raise exception 'Informe os ajustes autorizados (até 500 caracteres).';
  end if;
  perform set_config('vermillion.via_rpc','on',true);
  perform set_config('vermillion.edit_reason',case when p_open then trim(p_reason) else '' end,true);
  if pc.status='changes_requested' then
    update public.characters set status='submitted' where id=p_id;
  else
    update public.characters set edit_window=case when p_open then gen_random_uuid() end,
      version=version+1 where id=p_id;
  end if;
end $$;
revoke all on function public.set_sheet_editing from public,anon;
grant execute on function public.set_sheet_editing to authenticated;

create or replace function public.check_character_version(p_character_id uuid,p_expected_version integer)
returns public.characters language plpgsql security definer set search_path=pg_catalog as $$
declare pc public.characters;
begin
  select * into pc from public.characters where id=p_character_id for update;
  if not found or pc.owner_id is distinct from auth.uid() or
    (pc.status<>'draft' and pc.edit_window is null) then raise insufficient_privilege; end if;
  if pc.version is distinct from p_expected_version then raise exception 'Ficha salva em outro lugar. Recarregue antes de continuar.' using errcode='P0003'; end if;
  perform set_config('vermillion.via_rpc','on',true);
  return pc;
end $$;

create or replace function public.update_character_profile(p_character_id uuid,p_expected_version int,p_occupation text,p_public_story text)
returns integer language plpgsql security definer set search_path=pg_catalog as $$
declare pc public.characters;
begin
  pc:=public.check_character_version(p_character_id,p_expected_version);
  if pc.status not in ('published','approved') then raise insufficient_privilege; end if;
  update public.characters set version=version+1 where id=pc.id;
  update public.character_details set occupation=p_occupation,public_story=nullif(trim(p_public_story),'') where character_id=pc.id;
  return pc.version+1;
end $$;

create function public.save_sheet_story(p_character_id uuid,p_expected_version integer,
  p_generation smallint default null,p_resonance text default null,p_features text default null,
  p_appearance text default null,p_personality text default null,p_human_history text default null,
  p_embrace_account text default null,p_after_embrace text default null,p_haven_notes text default null,
  p_relationships text default null,p_possessions text default null,p_private_notes text default null,
  p_public_story text default null)
returns public.characters language plpgsql security definer set search_path=pg_catalog as $$
declare pc public.characters;
begin
  pc:=public.save_character_story(p_character_id,p_expected_version,p_appearance,p_personality,
    p_human_history,p_embrace_account,p_after_embrace,p_haven_notes,p_relationships,p_possessions,
    p_private_notes,p_public_story);
  update public.character_details set generation=p_generation,resonance=nullif(trim(p_resonance),''),
    distinguishing_features=nullif(trim(p_features),'') where character_id=pc.id;
  if not found then raise no_data_found; end if;
  return pc;
end $$;
revoke all on function public.save_sheet_story from public,anon;
grant execute on function public.save_sheet_story to authenticated;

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
    or (reference_date is null and extract(year from p_embrace_date) > 2027)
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
create or replace function commit_character_creation(p_character_id uuid, p_owner uuid,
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
  if not found or pc.owner_id is distinct from p_owner or (pc.status<>'draft' and pc.edit_window is null) then
    raise exception 'Ficha indisponível.' using errcode='42501';
  end if;
  if pc.version is distinct from p_version then raise exception 'Versão desatualizada.' using errcode='P0003'; end if;
  select settings into cfg from chronicles where id=pc.chronicle_id for share;
  if not exists (select from chronicle_memberships where chronicle_id=pc.chronicle_id and user_id=p_owner) then
    raise exception 'Sem acesso à crônica.';
  end if;
  perform set_config('vermillion.via_rpc','on',true);
  perform set_config('vermillion.sheet_actor',p_owner::text,true);
  if p_step=4 then
    if pc.status in ('approved','published') and exists(
      select from jsonb_array_elements(p_input->'specs') s where s->>'origin'='xp'
    ) then raise exception 'Compras de criação exigem aprovação.'; end if;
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
    if pc.status in ('submitted','approved','published') then
      update characters set edit_window=null,version=version+1 where id=pc.id;
      return pc.version+1;
    end if;
    update characters set status='submitted' where id=pc.id;
    insert into review_events(character_id,reviewer_id,action) values(pc.id,p_owner,'submitted');
    return pc.version+1;
  else raise exception 'Etapa inválida.';
  end if;
  update characters set version=version+1, creation_step=greatest(creation_step,p_step) where id=pc.id;
  return pc.version+1;
end;
$$;

-- A single logical diff per transaction, including wizard steps that delete
-- and recreate all rows. Never store share tokens or volatile row identifiers.
create table vm_private.sheet_history (
  id bigint generated always as identity primary key,
  character_id uuid not null,
  window_id uuid,
  actor uuid,
  username text,
  changed_at timestamptz not null default clock_timestamp(),
  reason text,
  changes jsonb not null
);
create index on vm_private.sheet_history(character_id,id desc);
revoke all on vm_private.sheet_history from public,anon,authenticated,service_role;
alter table vm_private.sheet_history enable row level security;

create function vm_private.sheet_fields(pc uuid) returns jsonb language plpgsql
set search_path=pg_catalog as $$
declare
  snap jsonb := public.build_character_snapshot(pc);
  fields jsonb;
  group_name text;
  entries jsonb;
begin
  if snap is null then return null; end if;
  fields := (coalesce(nullif(snap->'character','null'::jsonb),'{}') - array['id','version','updated_at','created_at','public_share_token','creation_step'])
    || (coalesce(nullif(snap->'details','null'::jsonb),'{}') - array['character_id','updated_at'])
    || (coalesce(nullif(snap->'tracks','null'::jsonb),'{}') - array['character_id','updated_at']);
  foreach group_name in array array['attributes','skills','disciplines','specializations','powers',
                                     'advantages','flaws','convictions','touchstones'] loop
    select case when group_name in ('attributes','skills') then
      jsonb_object_agg(group_name||'.'||coalesce(item->>'attribute_id',item->>'skill_id'),item->'value')
    else jsonb_build_object(group_name,jsonb_agg(clean order by clean)) end
    into entries
    from jsonb_array_elements(snap->group_name) item
    cross join lateral (select (item - array['id','character_id','created_at','conviction_id']) ||
      case when group_name='touchstones' then jsonb_build_object('conviction',
        (select c->>'label' from jsonb_array_elements(snap->'convictions') c where c->>'id'=item->>'conviction_id'))
      else '{}'::jsonb end as clean) normalized;
    fields:=fields||coalesce(entries,'{}');
  end loop;
  return fields||jsonb_build_object('xp',(select jsonb_agg(to_jsonb(x)-array['character_id','created_at'] order by x.id)
    from public.xp_ledger x where character_id=pc));
end $$;

create function vm_private.audit_sheet() returns trigger language plpgsql security definer
set search_path=pg_catalog as $$
declare
  row_data jsonb := coalesce(to_jsonb(new),to_jsonb(old));
  pc uuid := (case when tg_table_name='characters' then row_data->>'id' else row_data->>'character_id' end)::uuid;
  key_name text := 'vermillion.pc_'||replace(pc::text,'-','');
  prior jsonb := nullif(current_setting(key_name,true),'')::jsonb;
  following jsonb;
  delta jsonb;
  who uuid;
  scope_note text;
begin
  if tg_when='BEFORE' then
    if prior is null then
      perform set_config(key_name,coalesce(vm_private.sheet_fields(pc),'{}')::text,true);
    end if;
    return case when tg_op='DELETE' then old else new end;
  end if;
  if prior is null then return null; end if;
  perform set_config(key_name,'',true);
  following:=vm_private.sheet_fields(pc);
  if following is null then return null; end if;
  select jsonb_object_agg(k,jsonb_build_array(prior->k,following->k)) into delta
    from jsonb_object_keys(prior||following) k where prior->k is distinct from following->k;
  if delta is null then return null; end if;
  who:=coalesce(auth.uid(),nullif(current_setting('vermillion.sheet_actor',true),'')::uuid);
  if delta ? 'edit_window' and following->>'edit_window' is not null then
    if following->>'status'='changes_requested' then
      select comment into scope_note from public.review_events
        where character_id=pc and action='changes_requested' order by created_at desc limit 1;
    else
      scope_note:=current_setting('vermillion.edit_reason',true);
    end if;
  end if;
  insert into vm_private.sheet_history(character_id,window_id,actor,username,reason,changes)
    values(pc,coalesce(following->>'edit_window',prior->>'edit_window')::uuid,who,
      (select username from public.profiles where id=who),scope_note,delta);
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['characters','character_details','character_attributes','character_skills',
    'character_disciplines','character_specializations','character_powers','character_advantages',
    'character_flaws','character_convictions','character_touchstones','character_tracks','xp_ledger'] loop
    execute format('create trigger audit_before before insert or update or delete on public.%I
      for each row execute function vm_private.audit_sheet()',t);
    execute format('create constraint trigger audit_done after insert or update or delete on public.%I
      deferrable initially deferred for each row execute function vm_private.audit_sheet()',t);
  end loop;
end $$;

create function public.sheet_history_page(p_id uuid,p_before bigint default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
begin
  if not exists(select from public.characters where id=p_id and vm_private.sheet_admin(chronicle_id))
    then raise insufficient_privilege; end if;
  return (select coalesce(jsonb_agg(h order by h.id desc),'[]') from
    (select * from vm_private.sheet_history where character_id=p_id and (p_before is null or id<p_before)
      order by id desc limit 21) h);
end $$;
revoke all on function public.sheet_history_page from public,anon;
grant execute on function public.sheet_history_page to authenticated;
revoke all on function vm_private.audit_sheet,vm_private.sheet_fields,vm_private.sheet_transition,
  vm_private.sheet_admin from public,anon,authenticated,service_role;
