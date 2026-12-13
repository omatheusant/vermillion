-- Duas partes por conversa. A primeira é sempre um personagem jogador.
-- A segunda é outro personagem, uma identidade de NPC ou um narrador específico.
create table vm_private.operators (
  npc_id uuid references public.npcs(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  primary key(npc_id,user_id)
);
create table vm_private.threads (
  id uuid primary key default gen_random_uuid(),
  pc_a uuid not null references public.characters(id) on delete cascade,
  pc_b uuid references public.characters(id) on delete cascade,
  npc_id uuid references public.npcs(id) on delete cascade,
  narrator uuid references public.profiles(id) on delete cascade,
  seen_a bigint not null default 0,
  seen_b bigint not null default 0,
  archived_a boolean not null default false,
  archived_b boolean not null default false,
  check(num_nonnulls(pc_b,npc_id,narrator)=1 and (pc_b is null or pc_a<pc_b)),
  unique(pc_a,pc_b), unique(pc_a,npc_id), unique(pc_a,narrator)
);
create index vm_thread_npc on vm_private.threads(npc_id);
create index vm_thread_peer on vm_private.threads(pc_b);
create index vm_thread_narrator on vm_private.threads(narrator);
create table vm_private.letters (
  seq bigint generated always as identity primary key,
  thread_id uuid not null references vm_private.threads(id) on delete cascade,
  from_a boolean not null,
  written_by uuid references public.profiles(id) on delete set null,
  body text not null check(length(body) between 1 and 4000 and body ~ '[^[:space:]]'),
  sent_at timestamptz not null default clock_timestamp()
);
create index vm_letter_order on vm_private.letters(thread_id,seq desc);
create index vm_letter_rate on vm_private.letters(written_by,sent_at desc);
alter table vm_private.operators enable row level security;
alter table vm_private.threads enable row level security;
alter table vm_private.letters enable row level security;


create function vm_private.operates(npc uuid, realm uuid)
returns boolean language sql stable set search_path='' as $$
  select exists(select 1 from public.npcs n join public.chronicle_memberships m on m.chronicle_id=n.chronicle_id
    where n.id=npc and n.chronicle_id=realm and n.status='published' and m.user_id=auth.uid()
    and (m.role='admin' or (m.role='storyteller' and exists(
      select 1 from vm_private.operators o where o.npc_id=n.id and o.user_id=m.user_id))))
$$;

-- Verificada também nas respostas e quando as permissões mudam.
create function vm_private.can_open(t vm_private.threads, pc uuid, team boolean, realm uuid)
returns boolean language sql stable set search_path='' as $$
  select case when team then
    (t.narrator=auth.uid() or vm_private.operates(t.npc_id,realm))
    and exists(select 1 from public.characters where id=t.pc_a and chronicle_id=realm and status<>'archived')
  else
    vm_private.owns(pc,realm) and (
      (t.pc_b is not null and pc in(t.pc_a,t.pc_b) and vm_private.visible_pc(t.pc_a,realm) and vm_private.visible_pc(t.pc_b,realm))
      or (pc=t.pc_a and (t.narrator is not null or exists(select 1 from public.npcs n
        where n.id=t.npc_id and n.status='published' and n.chronicle_id=realm)))
    )
  end
$$;

create function public.vm_mail(op text, p jsonb)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, vm_private, pg_temp as $$
declare
  actor uuid := auth.uid();
  realm uuid := (select id from public.chronicles where slug='vermillion');
  staff_role text := (select role::text from public.chronicle_memberships where user_id=actor and chronicle_id=realm);
  result jsonb;
  pc uuid := (p->>'pc')::uuid;
  target uuid := (p->>'target')::uuid;
  npc uuid := (p->>'npc')::uuid;
  team boolean := coalesce((p->>'team')::boolean,false);
  conversation uuid := (p->>'thread')::uuid;
  room threads%rowtype;
  first_side boolean;
  latest bigint;
begin
  if actor is null or realm is null or op is null or p is null then raise insufficient_privilege; end if;
  if op in ('assign','operators') then
    if staff_role is distinct from 'admin' then raise insufficient_privilege; end if;
    if op='operators' then
      return jsonb_build_object(
        'staff',coalesce((select jsonb_agg(jsonb_build_object('id',m.user_id,'name',f.username))
          from public.chronicle_memberships m join public.profiles f on f.id=m.user_id
          where m.chronicle_id=realm and m.role='storyteller'),'[]'),
        'assigned',coalesce((select jsonb_agg(o) from operators o join public.npcs n on n.id=o.npc_id where n.chronicle_id=realm),'[]'));
    end if;
    if not exists(select 1 from public.npcs where id=npc and chronicle_id=realm) then raise insufficient_privilege; end if;
    if (p->>'enable')::boolean then
      if not exists(select 1 from public.chronicle_memberships where user_id=target and chronicle_id=realm and role='storyteller')
        then raise insufficient_privilege; end if;
      insert into operators values(npc,target) on conflict do nothing;
    else delete from operators where npc_id=npc and user_id=target;
    end if;
    return 'true';
  end if;

  if team then
    if staff_role is null or staff_role not in ('admin','storyteller') then raise insufficient_privilege; end if;
  elsif not owns(pc,realm) then raise insufficient_privilege;
  end if;

  if op='directory' then
    return jsonb_build_object(
      'npcs',coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'name',n.name,'path',n.portrait_path) order by n.name)
        from public.npcs n where team and operates(n.id,realm)),'[]'),
      'players',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.name) order by c.name)
        from public.characters c where c.chronicle_id=realm and c.status<>'archived' and
        (team or (visible_pc(pc,realm) and c.id<>pc and visible_pc(c.id,realm)))),'[]'));
  end if;
  if op in ('inbox','unread') then
    with accessible as (
      select t.*, (not team and pc=t.pc_a) as side_a from threads t where can_open(t,pc,team,realm)
    ), summaries as (
      select a.id, case when a.side_a then a.archived_a else a.archived_b end as archived,
        case when a.narrator is null then 'IC' else 'OOC' end as mode,
        c.id as player,coalesce(c.name,n.name,'Narração') as name,n.portrait_path as path,
        case when team then coalesce(staff_npc.name,'Narração') end as identity,
        left(last_letter.body,90) as preview,last_letter.sent_at,
        (select count(*) from letters l where l.thread_id=a.id and l.from_a<>a.side_a
         and l.seq>case when a.side_a then a.seen_a else a.seen_b end) as unread
      from accessible a
      left join public.characters c on c.id=case when a.side_a then a.pc_b else a.pc_a end
      left join public.npcs n on a.side_a and n.id=a.npc_id
      left join public.npcs staff_npc on team and staff_npc.id=a.npc_id
      join lateral (select body,sent_at from letters where thread_id=a.id order by seq desc limit 1) last_letter on true
    ) select case when op='inbox' then coalesce(jsonb_agg(s order by s.sent_at desc),'[]')
      else to_jsonb(coalesce(sum(unread),0)) end into result from summaries s;
    return result;
  end if;

  if op='send' then
    perform pg_advisory_xact_lock(hashtextextended(actor::text,12));
    if (select count(*) from letters where written_by=actor and sent_at>clock_timestamp()-interval '1 minute')>=24
      then raise exception 'Limite de mensagens'; end if;
    if conversation is null then
      if team then
        if not exists(select 1 from public.characters c where c.id=target and c.chronicle_id=realm and c.status<>'archived')
          then raise insufficient_privilege; end if;
        if npc is not null then
          if not operates(npc,realm) then raise insufficient_privilege; end if;
          insert into threads(pc_a,npc_id) values(target,npc)
            on conflict(pc_a,npc_id) do update set archived_b=false returning id into conversation;
        else
          insert into threads(pc_a,narrator) values(target,actor)
            on conflict(pc_a,narrator) do update set archived_b=false returning id into conversation;
        end if;
      else
        if npc is not null or target=pc or not visible_pc(pc,realm) or not visible_pc(target,realm) then raise insufficient_privilege; end if;
        insert into threads(pc_a,pc_b) values(least(pc,target),greatest(pc,target))
          on conflict(pc_a,pc_b) do update set archived_a=false returning id into conversation;
      end if;
    end if;
  end if;

  select * into room from threads t where t.id=conversation and can_open(t,pc,team,realm) for update;
  if not found then raise insufficient_privilege; end if;
  first_side:=not team and pc=room.pc_a;
  if op='send' then
    insert into letters(thread_id,from_a,written_by,body) values(room.id,first_side,actor,p->>'body');
    update threads set archived_a=false,archived_b=false where id=room.id;
    return to_jsonb(room.id);
  elsif op='archive' then
    if first_side then update threads set archived_a=(p->>'archived')::boolean where id=room.id;
    else update threads set archived_b=(p->>'archived')::boolean where id=room.id; end if;
    return 'true';
  elsif op='read' then
    select max(seq) into latest from letters where thread_id=room.id and seq<=(p->>'through')::bigint;
    if first_side then update threads set seen_a=greatest(seen_a,latest) where id=room.id;
    else update threads set seen_b=greatest(seen_b,latest) where id=room.id; end if;
    return 'true';
  elsif op='history' then
    return coalesce((select jsonb_agg(jsonb_build_object('seq',seq,'body',body,'mine',from_a=first_side,'sent_at',sent_at) order by seq)
       from letters where thread_id=room.id),'[]');
  end if;
  raise invalid_parameter_value;
end $$;
revoke all on function public.vm_mail(text,jsonb) from public, anon;
grant execute on function public.vm_mail(text,jsonb) to authenticated;
