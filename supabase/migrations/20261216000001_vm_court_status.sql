-- The last event is the current reputation. No event means neutral.
create table vm_private.court_status_log (
  id bigint generated always as identity primary key,
  character_id uuid not null references public.characters(id) on delete cascade,
  actor_id uuid not null,
  narrator text not null,
  changed_at timestamptz not null default clock_timestamp(),
  previous smallint not null check (previous between -5 and 5),
  score smallint not null check (score between -5 and 5 and score <> previous),
  reason text not null check (length(reason) between 1 and 2000 and reason ~ '[^[:space:]]')
);
create index court_status_latest on vm_private.court_status_log (character_id, id desc);
alter table vm_private.court_status_log enable row level security;
revoke all on vm_private.court_status_log from public, anon, authenticated;

create function public.vm_court_status(op text, p jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  actor uuid := auth.uid();
  pc uuid := (p->>'pc')::uuid;
  owner_id uuid;
  staff boolean;
  current_score smallint;
  requested smallint;
  explanation text;
  events jsonb;
begin
  select c.owner_id, exists (
    select 1 from public.chronicle_memberships m
    where m.chronicle_id = c.chronicle_id and m.user_id = actor and m.role in ('admin','storyteller')
  ) into owner_id, staff
  from public.characters c join public.chronicles r on r.id = c.chronicle_id
  where c.id = pc and r.slug = 'vermillion';
  if not found or actor is null or (not staff and (actor is distinct from owner_id or op is distinct from 'read')) then
    raise insufficient_privilege;
  end if;

  if op = 'history' then
    select coalesce(jsonb_agg(jsonb_build_object('at', l.changed_at, 'narrator', l.narrator,
      'previous', l.previous, 'score', l.score, 'reason', l.reason) order by l.id desc), '[]'::jsonb)
      into events from vm_private.court_status_log l where l.character_id = pc;
    return jsonb_build_object('score', coalesce(events->0->'score', '0'::jsonb), 'events', events);
  elsif op = 'set' then
    -- Serialize changes even when this character has never had a score.
    perform 1 from public.characters where id = pc for update;
  end if;
  select coalesce((select l.score from vm_private.court_status_log l
    where l.character_id = pc order by l.id desc limit 1), 0) into current_score;

  if op = 'read' then
    return to_jsonb(current_score);
  elsif op = 'set' then
    if jsonb_typeof(p->'reason') is distinct from 'string'
      or jsonb_typeof(p->'score') is distinct from 'number'
      or (p->>'score') !~ '^-?[0-5]$'
      or (p->>'previous') is distinct from current_score::text then
      raise invalid_parameter_value;
    end if;
    requested := (p->>'score')::smallint;
    explanation := btrim(p->>'reason');
    insert into vm_private.court_status_log(character_id, actor_id, narrator, previous, score, reason)
      values (pc, actor, coalesce((select username from public.profiles where id = actor), actor::text),
        current_score, requested, explanation);
    return 'true'::jsonb;
  end if;
  raise invalid_parameter_value;
end $$;
revoke all on function public.vm_court_status(text,jsonb) from public, anon;
grant execute on function public.vm_court_status(text,jsonb) to authenticated;
