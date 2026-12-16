-- Existing accounts deliberately have no pending entry.
create table vm_private.cinema (
  singleton boolean primary key default true check (singleton),
  trailer text check (trailer ~ '^https://[^[:space:]]+$' and length(trailer) <= 2048)
);
insert into vm_private.cinema default values;
alter table vm_private.cinema enable row level security;
revoke all on vm_private.cinema from public, anon, authenticated;

create table vm_private.intro (
  account uuid primary key references public.profiles(id) on delete cascade,
  seconds integer not null default 0 check (seconds >= 0),
  completed_at timestamptz
);
alter table vm_private.intro enable row level security;
revoke all on vm_private.intro from public, anon, authenticated;

create function vm_private.queue_intro() returns trigger
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
begin
  insert into vm_private.intro(account) values(new.id);
  return new;
end $$;
revoke all on function vm_private.queue_intro() from public, anon, authenticated;
create trigger queue_intro after insert on public.profiles
for each row execute function vm_private.queue_intro();

create function public.vm_intro(op text, p jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  actor uuid := auth.uid();
  state jsonb;
begin
  if actor is null then raise insufficient_privilege; end if;
  if op = 'pending' then
    select jsonb_build_object('account', account, 'seconds', seconds,
      'trailer', (select trailer from vm_private.cinema)) into state
      from vm_private.intro where account = actor and completed_at is null;
    return state;
  end if;
  if op in ('config','publish') then
    if not exists (
      select 1 from public.chronicle_memberships m join public.chronicles c on c.id = m.chronicle_id
      where m.user_id = actor and m.role = 'admin' and c.slug = 'vermillion'
    ) then raise insufficient_privilege; end if;
    if op = 'publish' then
      if jsonb_typeof(p->'url') is distinct from 'string' then raise invalid_parameter_value; end if;
      update vm_private.cinema set trailer = nullif(btrim(p->>'url'), '') where singleton;
    end if;
    return (select jsonb_build_object('trailer', trailer) from vm_private.cinema);
  end if;
  if (p->>'account') is distinct from actor::text then raise insufficient_privilege; end if;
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
