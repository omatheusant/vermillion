-- A renovação do token preserva a sessão. Ao encerrar a sessão, descarte seu progresso.
create table vm_private.admin_intro (
  session_id uuid primary key references auth.sessions(id) on delete cascade,
  account uuid not null references public.profiles(id) on delete cascade,
  seconds integer not null default 0 check (seconds >= 0),
  completed_at timestamptz
);
alter table vm_private.admin_intro enable row level security;
revoke all on vm_private.admin_intro from public, anon, authenticated;

create or replace function public.vm_intro(op text, p jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  actor uuid := auth.uid();
  state jsonb;
  login uuid := (auth.jwt()->>'session_id')::uuid;
  is_admin boolean;
begin
  if actor is null then raise insufficient_privilege; end if;
  is_admin := exists (
      select 1 from public.chronicle_memberships m join public.chronicles c on c.id = m.chronicle_id
      where m.user_id = actor and m.role = 'admin' and c.slug = 'vermillion'
    );
  if op = 'pending' then
    if is_admin and login is not null then
      select jsonb_build_object('account', actor, 'session', login,
        'seconds', coalesce(i.seconds, 0), 'trailer', c.trailer) into state
      from vm_private.cinema c
      left join vm_private.admin_intro i on i.session_id = login and i.account = actor
      where i.completed_at is null;
      return state;
    end if;
    select jsonb_build_object('account', account, 'seconds', seconds,
      'trailer', (select trailer from vm_private.cinema)) into state
      from vm_private.intro where account = actor and completed_at is null;
    return state;
  end if;
  if op in ('config','publish') then
    if not is_admin then raise insufficient_privilege; end if;
    if op = 'publish' then
      if jsonb_typeof(p->'url') is distinct from 'string' then raise invalid_parameter_value; end if;
      update vm_private.cinema set trailer = nullif(btrim(p->>'url'), '') where singleton;
    end if;
    return (select jsonb_build_object('trailer', trailer) from vm_private.cinema);
  end if;
  if (p->>'account') is distinct from actor::text then raise insufficient_privilege; end if;
  if is_admin and login is not null and op in ('finish', 'progress') then
    insert into vm_private.admin_intro as i (session_id, account, seconds, completed_at)
    values (login, actor, case when op = 'progress' then (p->>'seconds')::integer else 0 end,
      case when op = 'finish' then now() end)
    on conflict (session_id) do update
      set seconds = excluded.seconds, completed_at = excluded.completed_at
      where i.account = actor and i.completed_at is null;
    -- A conclusão também vale para o primeiro acesso se o papel mudar.
    if op = 'progress' then return 'true'::jsonb; end if;
  end if;
  if op = 'finish' then
    update vm_private.intro set completed_at = now()
      where account = actor and completed_at is null;
  elsif op = 'progress' then
    update vm_private.intro set seconds = (p->>'seconds')::integer
      where account = actor and completed_at is null;
  else
    raise invalid_parameter_value;
  end if;
  return 'true'::jsonb;
end $$;
revoke all on function public.vm_intro(text,jsonb) from public, anon;
grant execute on function public.vm_intro(text,jsonb) to authenticated;
