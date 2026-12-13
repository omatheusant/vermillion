create table vm_private.journal (
  id uuid primary key default gen_random_uuid(),
  pc_id uuid not null references public.characters(id) on delete cascade,
  title text not null check(length(title)<=160),
  category text not null check(length(category)<=80),
  body text not null check(length(body)<=100000),
  pinned boolean not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revision integer not null default 1
);
create index vm_journal_pc on vm_private.journal(pc_id,updated_at desc);
alter table vm_private.journal enable row level security;

create function public.vm_journal(op text, p jsonb)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, vm_private, pg_temp as $$
declare
  actor uuid := auth.uid();
  realm uuid := (select id from public.chronicles where slug='vermillion');
  staff_role text := (select role::text from public.chronicle_memberships where user_id=actor and chronicle_id=realm);
  result jsonb;
  pc uuid := (p->>'pc')::uuid;
  item uuid := (p->>'id')::uuid;
  version integer := (p->>'revision')::integer;
begin
  if actor is null or realm is null or op is null or p is null then raise insufficient_privilege; end if;
  if not owns(pc,realm) then raise insufficient_privilege; end if;
  if op='list' then
    return coalesce((select jsonb_agg(j order by pinned desc,updated_at desc) from journal j where pc_id=pc),'[]');
  elsif op='delete' then
    delete from journal where id=item and pc_id=pc and revision=version;
  elsif op='save' and version=0 then
    insert into journal(id,pc_id,title,category,body,pinned)
      values(item,pc,p->>'title',p->>'category',p->>'body',(p->>'pinned')::boolean);
  elsif op='save' then
    update journal set title=p->>'title',category=p->>'category',body=p->>'body',
      pinned=(p->>'pinned')::boolean,updated_at=now(),revision=revision+1
      where pc_id=pc and id=item and revision=version;
  else raise invalid_parameter_value;
  end if;
  if not found then raise no_data_found; end if;
  return 'true';
  raise invalid_parameter_value;
end $$;
revoke all on function public.vm_journal(text,jsonb) from public, anon;
grant execute on function public.vm_journal(text,jsonb) to authenticated;
