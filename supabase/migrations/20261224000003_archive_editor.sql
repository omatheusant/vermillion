-- Council sessions (including stale browser tabs) may only read published media.
drop policy if exists chronicles_update_staff on public.chronicles;
revoke update,insert,delete,truncate on public.chronicles,public.npcs,public.locations,public.lineage_portraits,public.reference_clans from public,anon,authenticated;
drop policy codex_upload on storage.objects;
alter policy codex_read on storage.objects using (bucket_id='codex-images' and vm_private.codex_current(name));

-- Keep the immutable private versions and existing public resolver.
create or replace function public.vm_codex_images(op text,p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  cat text := p->>'category';
  rid text := p->>'id';
  field text := p->>'slot';
  actor_id uuid := '00000000-0000-0000-0000-000000000000'::uuid;
  prior vm_private.codex_images;
  first_image text;
  target text;
  file_name text;
begin
  if op='published' then
    return coalesce((select jsonb_agg(jsonb_build_object('id',record_id,'slot',slot,'image',image))
      from (select distinct on (record_id,slot) * from vm_private.codex_images
        where category=cat order by record_id,slot,revision desc) t
      where image is not null and vm_private.codex_visible(cat,record_id,slot)), '[]');
  end if;
  if auth.role() is distinct from 'service_role' or cat not in ('londres','condenados','clas') or (cat='clas' and op<>'history' and rid not in ('caitiff','thin_blood')) then raise insufficient_privilege; end if;
  if op='history' then
    return coalesce((select jsonb_agg(to_jsonb(t) order by revision desc)
      from vm_private.codex_images t where category=cat and (rid is null or (record_id=rid and slot=field))), '[]');
  end if;
  if op not in ('save','restore') or op is null or not vm_private.codex_visible(cat,rid,field)
    then raise exception 'invalid slot'; end if;
  perform pg_advisory_xact_lock(hashtextextended(cat||':'||rid||':'||field,0));
  select * into prior from vm_private.codex_images where category=cat and record_id=rid and slot=field
    order by revision desc limit 1;
  if coalesce(prior.revision,0) is distinct from (p->>'revision')::bigint then raise exception 'stale revision'; end if;
  first_image := prior.original;
  if op='restore' then
    if prior.revision is null then raise exception 'missing original'; end if;
    if p->>'version'='0' then target := first_image;
    else
      select image into strict target from vm_private.codex_images where category=cat and record_id=rid
        and slot=field and revision=(p->>'version')::bigint;
    end if;
  else
    target := p->>'image';
    if target is null then raise exception 'missing upload'; end if;
    if prior.revision is null then first_image := p->>'original'; end if;
    foreach file_name in array array[target,case when prior.revision is null then first_image end] loop
      if file_name is not null and (split_part(file_name,'/',1) <> actor_id::text or not exists(
        select from storage.objects where bucket_id='codex-images' and name=file_name)
        or exists(select from vm_private.codex_images where image=file_name or original=file_name))
        then raise exception 'invalid upload'; end if;
    end loop;
  end if;
  insert into vm_private.codex_images(category,record_id,slot,label,original,previous,image,actor,username,restored)
    values(cat,rid,field,p->>'label',first_image,case when prior.revision is null then first_image else prior.image end,
      target,actor_id,coalesce(p->>'editor','Acervo'),op='restore');
  return 'true';
end;
$$;
grant execute on function public.vm_codex_images(text,jsonb) to service_role;

-- Base assets use immutable public paths shared with Discord, messages and bonds.
-- Do not silently hide any outstanding Council override at cutover.
do $$begin
  if exists(select from (select distinct on(category,record_id,slot) * from vm_private.codex_images
    order by category,record_id,slot,revision desc) last_edit where image is not null and
    (category in ('npcs','locais') or category='clas' and record_id not in ('caitiff','thin_blood'))) then
    raise exception 'Reconcile new Council images before migrating';
  end if;
end$$;

create table vm_private.catalog_versions(
  version bigint generated always as identity primary key,
  kind text not null, rid text not null, assets jsonb not null,
  editor text not null, changed_at timestamptz not null default clock_timestamp()
);
create index on vm_private.catalog_versions(kind,rid,version desc);
revoke all on vm_private.catalog_versions from public,anon,authenticated;
alter table vm_private.catalog_versions enable row level security;

alter function public.vm_catalog(text,jsonb) rename to catalog_v1;
alter function public.catalog_v1(text,jsonb) set schema vm_private;
revoke all on function vm_private.catalog_v1(text,jsonb) from public,anon,authenticated,service_role;

create function public.vm_catalog(op text,p jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare
  k text:=p->>'kind'; rid text:=p->>'id'; rev text:=p->>'revision';
  realm uuid:=(select id from public.chronicles where slug='vermillion');
  item jsonb:=p->'item'; assets jsonb; old_assets jsonb;
  pics text[]; idx int; path text:=p->>'path'; field text:=p->>'slot';
begin
  if realm is null then raise no_data_found; end if;
  if k='settings' then
    if op='catalog' then
      return (select jsonb_build_array(jsonb_build_object('revision',x.xmin::text,
        'tenets',settings->'tenets','sects_enabled',settings->'sects_enabled','clans_enabled',settings->'clans_enabled',
        'ancilla_creation',settings->'ancilla_creation','allow_life_boon',settings->'allow_life_boon',
        'sabbat_players',settings->'sabbat_players','starting_budget',settings->'starting_budget'))
        from public.chronicles x where id=realm);
    end if;
    if op<>'saveCatalog' or exists(select from jsonb_array_elements_text(nullif(item->'clans_enabled','null')) v
       where not exists(select from public.reference_clans c where c.id=v.value)) then raise invalid_parameter_value; end if;
    update public.chronicles x set settings=coalesce(settings,'{}') || item ||
      jsonb_build_object('starting_budget',coalesce(settings->'starting_budget','{}') || (item->'starting_budget'))
      where id=realm and x.xmin::text=rev;
    if not found then raise sqlstate 'PT409'; end if;
    return '{"ok":true}';
  end if;
  if k='clans' and op='saveCatalog' and rev is not null and exists(
    select from public.reference_clans c where c.id=item->>'id' and to_jsonb(c.disciplines) is distinct from item->'disciplines'
  ) then raise invalid_parameter_value; end if;
  if op not in ('catalogImage','media') then return vm_private.catalog_v1(op,p); end if;
  if k='npcs' then
    select jsonb_build_object('portrait',portrait_path,'vampire',vampire_portrait_path,'gallery',gallery_paths)
      into assets from public.npcs x where id=rid::uuid and chronicle_id=realm and x.xmin::text=rev for update;
  elsif k='locations' then
    select jsonb_build_object('portrait',cover_path,'gallery',gallery_paths)
      into assets from public.locations x where id=rid::uuid and chronicle_id=realm and x.xmin::text=rev for update;
  elsif k='clans' then
    select jsonb_build_object('portrait',portrait_path) into assets from public.reference_clans x
      where id=rid and x.xmin::text=rev for update;
  end if;
  if assets is null then raise sqlstate 'PT409'; end if;
  if op='media' then
    return jsonb_build_object('ok',true,'assets',assets,'versions',(
      select coalesce(jsonb_agg(jsonb_build_object('version',version,'editor',editor,'date',changed_at)
        order by version desc),'[]') from vm_private.catalog_versions where kind=k and catalog_versions.rid=p->>'id'));
  end if;
  old_assets:=assets;
  if p->>'version' is not null then
    select v.assets into strict assets from vm_private.catalog_versions v
      where v.kind=k and v.rid=p->>'id' and version=(p->>'version')::bigint;
  elsif field='gallery' and k<>'clans' then
    pics:=array(select jsonb_array_elements_text(assets->'gallery'));
    idx:=(p->>'index')::int+1;
    if idx is null then
      pics:=case when path is null then '{}'::text[] else array_append(pics,path) end;
    elsif idx between 1 and cardinality(pics) then
      if path is null then pics:=pics[:idx-1] || pics[idx+1:]; else pics[idx]:=path; end if;
    else raise invalid_parameter_value; end if;
    assets:=assets||jsonb_build_object('gallery',pics);
  elsif field='portrait' or (field='vampire' and k='npcs') then
    assets:=assets||jsonb_build_object(field,case when k='clans' then coalesce(path,'') else path end);
  else raise invalid_parameter_value; end if;
  if not exists(select from vm_private.catalog_versions v where v.kind=k and v.rid=p->>'id') then
    insert into vm_private.catalog_versions(kind,rid,assets,editor) values(k,rid,old_assets,'Original');
  end if;
  pics:=array(select jsonb_array_elements_text(assets->'gallery'));
  if k='npcs' then
    update public.npcs set portrait_path=assets->>'portrait',vampire_portrait_path=assets->>'vampire',gallery_paths=pics where id=rid::uuid;
  elsif k='locations' then
    update public.locations set cover_path=assets->>'portrait',gallery_paths=pics where id=rid::uuid;
  else
    update public.reference_clans set portrait_path=assets->>'portrait' where id=rid;
  end if;
  insert into vm_private.catalog_versions(kind,rid,assets,editor) values(k,rid,assets,coalesce(p->>'editor','Acervo'));
  return '{"ok":true}';
end $$;
revoke all on function public.vm_catalog(text,jsonb) from public,anon,authenticated;
grant execute on function public.vm_catalog(text,jsonb) to service_role;
