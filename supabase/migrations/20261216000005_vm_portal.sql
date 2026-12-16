-- One authoritative history. The narration portal has its own account IDs.
alter table vm_private.court_status_log
  alter column actor_id drop not null,
  add column portal_actor_id text,
  add constraint court_one_actor check (num_nonnulls(actor_id, portal_actor_id) = 1);

-- Retain the original implementation privately for rollback and its read checks.
alter function public.vm_court_status(text,jsonb) set schema vm_private;
revoke all on function vm_private.vm_court_status(text,jsonb) from public, anon, authenticated;
create function public.vm_court_status(op text, p jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
begin
  if op is distinct from 'read' then raise insufficient_privilege; end if;
  return vm_private.vm_court_status(op,p);
end $$;
revoke all on function public.vm_court_status(text,jsonb) from public, anon;
grant execute on function public.vm_court_status(text,jsonb) to authenticated;

-- Existing notes and their threads stay in place, with the original authors.
alter table public.character_notes add column portal_author jsonb;
alter table public.character_note_entries add column portal_author jsonb;
alter table public.player_notes add column portal_author jsonb;
alter table public.player_note_entries add column portal_author jsonb;
revoke all on public.character_notes, public.character_note_entries,
  public.player_notes, public.player_note_entries from public, anon, authenticated;

create view vm_private.portal_notes as
  select id, chronicle_id, 'character' as scope, character_id as subject, category::text,
    title, body, created_at, author_id, portal_author from public.character_notes
  union all
  select id, chronicle_id, 'player', subject_user_id, category::text,
    title, body, created_at, author_id, portal_author from public.player_notes;
create view vm_private.portal_entries as
  select id, chronicle_id, 'character' as scope, note_id, body, created_at,
    author_id, portal_author from public.character_note_entries
  union all
  select id, chronicle_id, 'player', note_id, body, created_at,
    author_id, portal_author from public.player_note_entries;
revoke all on vm_private.portal_notes, vm_private.portal_entries from public, anon, authenticated;

create function vm_private.portal_threads(realm uuid, kind text, target uuid)
returns jsonb language sql stable set search_path = pg_catalog, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', n.id, 'title', n.title, 'category', n.category, 'body', n.body, 'at', n.created_at,
    'author', coalesce(n.portal_author->>'name', a.username, 'Autor removido'),
    'entries', coalesce((
      select jsonb_agg(jsonb_build_object('at', e.created_at, 'body', e.body,
        'author', coalesce(e.portal_author->>'name', b.username, 'Autor removido')) order by e.created_at)
      from vm_private.portal_entries e left join public.profiles b on b.id = e.author_id
      where e.note_id = n.id and e.scope = kind and e.chronicle_id = realm
    ), '[]'::jsonb)
  ) order by n.created_at desc), '[]'::jsonb)
  from vm_private.portal_notes n left join public.profiles a on a.id = n.author_id
  where n.chronicle_id = realm and n.scope = kind and n.subject = target
$$;
revoke all on function vm_private.portal_threads(uuid,text,uuid) from public, anon, authenticated;

create function public.vm_portal(op text, p jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  realm uuid := (select id from public.chronicles where slug = 'vermillion');
  pc uuid := (p->>'pc')::uuid;
  npc uuid := (p->>'npc')::uuid;
  account uuid := (p->>'account')::uuid;
  actor jsonb := p->'actor';
  target uuid;
  note uuid := (p->>'note')::uuid;
  request_id uuid := (p->>'requestId')::uuid;
  sheet_name text;
  sheet_status text;
  handle text;
  latest vm_private.court_status_log%rowtype;
  result jsonb;
begin
  if realm is null then raise no_data_found; end if;
  if op = 'characters' then
    return coalesce((select jsonb_agg(jsonb_build_object('pc', c.id, 'name', c.name,
      'account', a.id, 'username', a.username, 'status', c.status) order by c.name, a.username, c.id)
      from public.characters c join public.profiles a on a.id = c.owner_id
      where c.chronicle_id = realm), '[]'::jsonb);
  elsif op = 'npcs' then
    return coalesce((select jsonb_agg(jsonb_build_object('npc', n.id, 'name', n.name, 'status', n.status)
      order by n.name,n.id) from public.npcs n where n.chronicle_id = realm), '[]'::jsonb);
  elsif op = 'players' then
    return coalesce((select jsonb_agg(jsonb_build_object('account', a.id, 'username', a.username) order by a.username)
      from public.chronicle_memberships m join public.profiles a on a.id = m.user_id
      where m.chronicle_id = realm), '[]'::jsonb);
  end if;

  if npc is not null then
    if op <> 'read' then raise invalid_parameter_value; end if;
    select jsonb_build_object('name',n.name,'status',n.status,'summary',n.summary,
      'role',n.role,'domain',n.domain,'group',n.npc_group) into result
      from public.npcs n where n.id = npc and n.chronicle_id = realm;
    if not found then raise no_data_found; end if;
    return result;
  elsif pc is not null then
    select c.name, c.status, a.username into sheet_name, sheet_status, handle
      from public.characters c join public.profiles a on a.id = c.owner_id
      where c.id = pc and c.owner_id = account and c.chronicle_id = realm
      for update of c;
    if not found then raise no_data_found; end if;
    select * into latest from vm_private.court_status_log l where l.character_id = pc order by l.id desc limit 1;
  else
    select a.username into handle from public.profiles a
      join public.chronicle_memberships m on m.user_id = a.id
      where a.id = account and m.chronicle_id = realm for share of m;
    if not found then raise no_data_found; end if;
  end if;

  if op = 'read' then
    result := jsonb_build_object('username', handle, 'playerNotes', vm_private.portal_threads(realm,'player',account));
    if pc is null then return result; end if;
    return result || jsonb_build_object('name', sheet_name, 'status', sheet_status,
      'characterNotes', vm_private.portal_threads(realm,'character',pc),
      'score', coalesce(latest.score,0), 'revision', coalesce(latest.id,0)::text,
      'events', coalesce((select jsonb_agg(jsonb_build_object('at',l.changed_at,'narrator',l.narrator,
        'previous',l.previous,'score',l.score,'reason',l.reason) order by l.id desc)
        from vm_private.court_status_log l where l.character_id = pc), '[]'::jsonb));
  end if;
  if nullif(btrim(actor->>'id'),'') is null or nullif(btrim(actor->>'name'),'') is null then
    raise invalid_parameter_value;
  end if;
  if op = 'status' then
    if pc is null or sheet_status not in ('approved','published')
      or p->>'revision' is distinct from coalesce(latest.id,0)::text then
      raise exception 'Recarregue a ficha' using errcode = 'PT409';
    end if;
    if jsonb_typeof(p->'score') is distinct from 'number' or (p->>'score') !~ '^-?[0-5]$'
      or jsonb_typeof(p->'reason') is distinct from 'string' then raise invalid_parameter_value; end if;
    insert into vm_private.court_status_log(character_id, portal_actor_id, narrator, previous, score, reason)
      values (pc, actor->>'id', actor->>'name', coalesce(latest.score,0), (p->>'score')::smallint, btrim(p->>'reason'));
    return jsonb_build_object('ok',true);
  end if;

  target := case p->>'scope' when 'character' then pc when 'player' then account end;
  if target is null then raise invalid_parameter_value; end if;
  if op in ('reply','deleteNote') then
    if p->>'scope' = 'character' then
      perform 1 from public.character_notes where id=note and character_id=target and chronicle_id=realm for update;
    else
      perform 1 from public.player_notes where id=note and subject_user_id=target and chronicle_id=realm for update;
    end if;
    if not found then raise no_data_found; end if;
  end if;
  if op = 'deleteNote' then
    if (select count(*) from vm_private.portal_entries e where e.note_id=note and e.scope=p->>'scope')
      is distinct from (p->>'entries')::int then
      raise exception 'Nota alterada' using errcode = 'PT409';
    end if;
    if p->>'scope' = 'character' then
      delete from public.character_notes where id=note;
    else
      delete from public.player_notes where id=note;
    end if;
    return jsonb_build_object('ok',true);
  end if;
  if request_id is null or coalesce(length(btrim(p->>'body')),0) not between 1 and 20000 then
    raise invalid_parameter_value;
  end if;
  if op = 'note' then
    if p->>'scope' = 'character' then
      insert into public.character_notes(id,chronicle_id,character_id,portal_author,category,title,body)
        values(request_id,realm,target,actor,(p->>'category')::public.character_note_category,nullif(p->>'title',''),p->>'body');
    else
      insert into public.player_notes(id,chronicle_id,subject_user_id,portal_author,category,title,body)
        values(request_id,realm,target,actor,(p->>'category')::public.player_note_category,nullif(p->>'title',''),p->>'body');
    end if;
  elsif op = 'reply' then
    if p->>'scope' = 'character' then
      insert into public.character_note_entries(id,chronicle_id,note_id,portal_author,body)
        values(request_id,realm,note,actor,p->>'body');
    else
      insert into public.player_note_entries(id,chronicle_id,note_id,portal_author,body)
        values(request_id,realm,note,actor,p->>'body');
    end if;
  else raise invalid_parameter_value;
  end if;
  return jsonb_build_object('ok',true);
end $$;
revoke all on function public.vm_portal(text,jsonb) from public, anon, authenticated;
grant execute on function public.vm_portal(text,jsonb) to service_role;
