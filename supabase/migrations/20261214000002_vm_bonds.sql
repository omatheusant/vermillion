create table vm_private.relationships (
  pc_id uuid references public.characters(id) on delete cascade,
  other_id uuid references public.characters(id) on delete cascade,
  kind text not null check(kind in ('Aliado','Amigo','Interesse romântico','Amante','Mentor','Protegido','Rival','Inimigo','Conhecido','Relação familiar','Relação profissional','Relação indefinida','Relação personalizada')),
  custom text check(length(custom)<=90),
  note text check(length(note)<=3000),
  primary key(pc_id,other_id),
  check(pc_id<>other_id),
  check(kind<>'Relação personalizada' or coalesce(trim(custom),'')<>'')
);
create table vm_private.trust (
  pc_id uuid references public.characters(id) on delete cascade,
  npc_id uuid references public.npcs(id) on delete cascade,
  score smallint not null check(score between -5 and 5),
  primary key(pc_id,npc_id)
);
create table vm_private.trust_log (
  id uuid primary key default gen_random_uuid(),
  pc_id uuid references public.characters(id) on delete cascade,
  npc_id uuid references public.npcs(id) on delete set null,
  npc_name text not null,
  previous smallint,
  score smallint,
  reason text not null check(length(trim(reason)) between 1 and 2000),
  changed_by uuid references public.profiles(id) on delete set null,
  changed_at timestamptz not null default now()
);
create index vm_trust_audit on vm_private.trust_log(pc_id,changed_at desc);
alter table vm_private.relationships enable row level security;
alter table vm_private.trust enable row level security;
alter table vm_private.trust_log enable row level security;


create function public.vm_bonds(op text, p jsonb)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, vm_private, pg_temp as $$
declare
  actor uuid := auth.uid();
  realm uuid := (select id from public.chronicles where slug='vermillion');
  staff_role text := (select role::text from public.chronicle_memberships where user_id=actor and chronicle_id=realm);
  result jsonb;
  pc uuid := (p->>'pc')::uuid;
  target uuid := (p->>'target')::uuid;
  old_score smallint;
  new_score smallint;
  npc_name text;
begin
  if actor is null or realm is null or op is null or p is null then raise insufficient_privilege; end if;
  if op in ('admin','rate','remove') then
    if staff_role is distinct from 'admin' or not exists(
      select 1 from public.characters where id=pc and chronicle_id=realm
    ) then raise insufficient_privilege; end if;
    if op='admin' then
      return jsonb_build_object(
        'npcs',coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'name',n.name,'score',t.score,'status',n.status) order by n.name)
          from public.npcs n left join trust t on t.npc_id=n.id and t.pc_id=pc
          where n.chronicle_id=realm and (n.status='published' or t.score is not null)),'[]'),
        'history',coalesce((select jsonb_agg(l order by changed_at desc) from trust_log l where pc_id=pc),'[]'));
    end if;
    select name into npc_name from public.npcs where id=target and chronicle_id=realm
      and (status='published' or op='remove') for update;
    if not found then raise insufficient_privilege; end if;
    select score into old_score from trust where pc_id=pc and npc_id=target;
    if op='rate' then
      if (p->>'score') is null or (p->>'score') !~ '^-?[0-5]$' then raise invalid_parameter_value; end if;
      new_score:=(p->>'score')::smallint;
      insert into trust values(pc,target,new_score) on conflict(pc_id,npc_id) do update set score=excluded.score;
    else
      delete from trust where pc_id=pc and npc_id=target;
      if not found then raise no_data_found; end if;
    end if;
    if not coalesce(p->>'reason','') ~ '[^[:space:]]' then raise invalid_parameter_value; end if;
    insert into trust_log(pc_id,npc_id,npc_name,previous,score,reason,changed_by)
      values(pc,target,npc_name,old_score,new_score,p->>'reason',actor);
    return 'true';
  end if;
  if not owns(pc,realm) then raise insufficient_privilege; end if;
  if op='list' then
    return jsonb_build_object(
      'npcs',coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'name',n.name,'score',t.score,'path',n.portrait_path) order by n.name)
        from trust t join public.npcs n on n.id=t.npc_id where t.pc_id=pc and n.status='published' and n.chronicle_id=realm),'[]'),
      'players',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'kind',r.kind,'custom',r.custom,'note',r.note) order by c.name)
        from public.public_characters c join public.characters ch on ch.id=c.id
        left join relationships r on r.pc_id=pc and r.other_id=c.id
        where ch.chronicle_id=realm and c.id<>pc),'[]'));
  elsif op='unlink' then
    delete from relationships where pc_id=pc and other_id=target;
    if not found then raise no_data_found; end if;
    return 'true';
  elsif op='link' and visible_pc(target,realm) then
    insert into relationships values(pc,target,p->>'kind',p->>'custom',p->>'note')
      on conflict(pc_id,other_id) do update set kind=excluded.kind,custom=excluded.custom,note=excluded.note;
    return 'true';
  end if;
  raise invalid_parameter_value;
end $$;
revoke all on function public.vm_bonds(text,jsonb) from public, anon;
grant execute on function public.vm_bonds(text,jsonb) to authenticated;
