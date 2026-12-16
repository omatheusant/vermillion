-- Coalesce renames before delivery. An ACK can remove only the exact revision sent.
create table vm_private.portal_outbox (
  kind text not null,
  source uuid not null,
  revision bigint generated always as identity primary key,
  account uuid,
  name text not null,
  auto_create boolean not null,
  unique(kind,source)
);
alter table vm_private.portal_outbox enable row level security;
revoke all on vm_private.portal_outbox from public,anon,authenticated;
create function vm_private.queue_portal_record() returns trigger
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  account_id uuid;
begin
  if tg_op = 'DELETE' then
    delete from vm_private.portal_outbox where kind=tg_table_name and source=old.id;
    return old;
  end if;
  if not exists(select 1 from public.chronicles where id=new.chronicle_id and slug='vermillion') then
    delete from vm_private.portal_outbox where kind=tg_table_name and source=new.id;
    return new;
  end if;
  if tg_op='UPDATE' and new.name is not distinct from old.name and new.chronicle_id=old.chronicle_id then return new; end if;
  if tg_table_name='characters' then account_id:=new.owner_id; end if;
  insert into vm_private.portal_outbox as o(kind,source,account,name,auto_create)
    values(tg_table_name,new.id,account_id,new.name,tg_op='INSERT')
    on conflict(kind,source) do update set name=excluded.name,account=excluded.account,
      revision=default,auto_create=o.auto_create or excluded.auto_create;
  return new;
end $$;
revoke all on function vm_private.queue_portal_record() from public, anon, authenticated;
create trigger portal_character after insert or update of name,chronicle_id or delete on public.characters
  for each row execute function vm_private.queue_portal_record();
create trigger portal_npc after insert or update of name,chronicle_id or delete on public.npcs
  for each row execute function vm_private.queue_portal_record();

create function public.portal_delivery(acknowledged text[]) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
  delete from vm_private.portal_outbox where revision=any(acknowledged::bigint[]);
  return coalesce((select jsonb_agg(jsonb_build_object('revision',q.revision::text,'kind',q.kind,
    'source',q.source,'name',q.name,'account',q.account,'create',q.auto_create) order by q.revision)
    from (select * from vm_private.portal_outbox order by revision limit 15) q),'[]'::jsonb);
end $$;
revoke all on function public.portal_delivery(text[]) from public,anon,authenticated;
grant execute on function public.portal_delivery(text[]) to service_role;
