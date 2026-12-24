-- Keep the original RPC available to older clients. The version check, public
-- fields and private identity change share the same transaction and row lock.
create function public.save_wizard_identity(
  p_character_id uuid, p_expected_version integer, p_name text, p_real_name text,
  p_social_name text default null, p_apparent_age smallint default null,
  p_nationality text default null, p_occupation text default null, p_concept text default null,
  p_ambition text default null, p_desire text default null
) returns public.characters language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare
  saved public.characters;
begin
  if length(trim(p_real_name)) > 160 then raise invalid_parameter_value; end if;
  saved := public.save_character_identity(p_character_id,p_expected_version,p_name,p_social_name,
    p_apparent_age,p_nationality,p_occupation,p_concept,p_ambition,p_desire);
  update public.character_details set real_name=nullif(trim(p_real_name),'') where character_id=saved.id;
  if not found then raise no_data_found; end if;
  return saved;
end $$;
revoke all on function public.save_wizard_identity from public,anon;
grant execute on function public.save_wizard_identity to authenticated;

-- Lineages with no clan must never be selectable as a regular clan.
create table public.lineage_portraits (
  id text primary key check (id in ('caitiff','thin_blood')),
  name text not null,
  portrait_path text
);
insert into public.lineage_portraits(id,name) values ('caitiff','Caitiff'),('thin_blood','Sangue-Ralo');
alter table public.lineage_portraits enable row level security;
revoke all on public.lineage_portraits from public,anon,authenticated;
grant select on public.lineage_portraits to anon,authenticated;
create policy lineage_portraits_read on public.lineage_portraits for select using(true);

alter function public.vm_catalog(text,jsonb) set schema vm_private;
revoke all on function vm_private.vm_catalog(text,jsonb) from public,anon,authenticated,service_role;
create function public.vm_catalog(op text,p jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
  if p->>'kind'='clans' then
    if op='catalog' then
      return vm_private.vm_catalog(op,p) || (select jsonb_agg(jsonb_build_object(
        'id',l.id,'name',l.name,'revision',l.xmin::text,'portraitOnly',true) order by l.name)
        from public.lineage_portraits l);
    elsif op='catalogImage' and p->>'id' in ('caitiff','thin_blood') then
      if p->>'slot' is distinct from 'portrait' then raise invalid_parameter_value; end if;
      update public.lineage_portraits l set portrait_path=p->>'path'
        where l.id=p->>'id' and l.xmin::text=p->>'revision';
      if not found then raise sqlstate 'PT409'; end if;
      return '{"ok":true}';
    elsif op='saveCatalog' and lower(p#>>'{item,id}') in ('caitiff','thin_blood') then
      raise invalid_parameter_value;
    end if;
  end if;
  return vm_private.vm_catalog(op,p);
end $$;
revoke all on function public.vm_catalog(text,jsonb) from public,anon,authenticated;
grant execute on function public.vm_catalog(text,jsonb) to service_role;
