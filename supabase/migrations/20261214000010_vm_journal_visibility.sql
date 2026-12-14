-- A ausência de autorização mantém todas as anotações privadas.
create table vm_private.public_journals (
  pc_id uuid primary key references public.characters(id) on delete cascade,
  granted_by uuid not null
);
alter table vm_private.public_journals enable row level security;
revoke all on vm_private.public_journals from public, anon, authenticated;

create function public.vm_journal_visibility(op text, p jsonb)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, vm_private, pg_temp as $$
declare
  pc uuid := (p->>'pc')::uuid;
  realm uuid := (select id from public.chronicles where slug='vermillion');
  eligible boolean := visible_pc(pc, realm);
  enabled boolean := exists (
    select 1 from public_journals j join public.characters c on c.id=j.pc_id
    where j.pc_id=pc and j.granted_by=c.owner_id
  );
begin
  if op='public' then return to_jsonb(enabled and eligible); end if;
  if op='read' then
    if not (enabled and eligible) then return null; end if;
    return coalesce((select jsonb_agg(jsonb_build_object(
      'title',title,'body',body,'created',created_at
    ) order by created_at desc, id) from journal where pc_id=pc), '[]'::jsonb);
  end if;

  if auth.uid() is null or not owns(pc, realm) then raise insufficient_privilege; end if;
  if op='publish' then
    if not eligible then raise insufficient_privilege; end if;
    insert into public_journals values(pc,auth.uid())
      on conflict(pc_id) do update set granted_by=excluded.granted_by;
    enabled := true;
  elsif op='hide' then
    delete from public_journals where pc_id=pc;
    enabled := false;
  elsif op is distinct from 'status' then raise insufficient_privilege;
  end if;
  return jsonb_build_object('enabled',enabled,'eligible',eligible);
end $$;
revoke all on function public.vm_journal_visibility(text,jsonb) from public;
grant execute on function public.vm_journal_visibility(text,jsonb) to anon, authenticated;
