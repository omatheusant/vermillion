-- Preserve existing trust scores, relationships and the private audit log.
alter table vm_private.trust_log add column narrator_id text, add column narrator_name text;

alter function public.vm_bonds(text,jsonb) set schema vm_private;
revoke all on function vm_private.vm_bonds(text,jsonb) from public, anon, authenticated;
create function public.vm_bonds(op text,p jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
  if op is null or op not in ('list','link','unlink') then raise insufficient_privilege; end if;
  return vm_private.vm_bonds(op,p);
end $$;
revoke all on function public.vm_bonds(text,jsonb) from public,anon;
grant execute on function public.vm_bonds(text,jsonb) to authenticated;

-- Existing private sheets wait for publication. New drafts enter automatically.
create table vm_private.portal_waiting_for_publication (
  pc uuid primary key references public.characters(id) on delete cascade
);
alter table vm_private.portal_waiting_for_publication enable row level security;
insert into vm_private.portal_waiting_for_publication(pc)
select c.id from public.characters c join public.chronicles r on r.id=c.chronicle_id
where r.slug='vermillion' and not exists(select 1 from public.public_characters v where v.id=c.id);

alter function public.vm_portal(text,jsonb) set schema vm_private;
revoke all on function vm_private.vm_portal(text,jsonb) from public,anon,authenticated,service_role;
create function public.vm_portal(op text,p jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare
  sheet uuid := (p->>'pc')::uuid;
  target uuid := (p->>'target')::uuid;
  realm uuid := (select id from public.chronicles where slug='vermillion');
  result jsonb;
  label text;
  prior smallint;
  score_value smallint;
  revision uuid;
begin
  if op='syncCharacters' then
    return coalesce((select jsonb_agg(jsonb_build_object('pc',c.id,'account',c.owner_id,
      'name',c.name,'status',c.status) order by c.id)
      from public.characters c
      where c.chronicle_id=realm and c.status<>'archived' and (
        not exists(select 1 from vm_private.portal_waiting_for_publication w where w.pc=c.id)
        or exists(select 1 from public.public_characters v where v.id=c.id)
      )), '[]'::jsonb);
  end if;
  if op='affinity' then
    perform 1 from public.characters c where c.id=sheet and c.owner_id=(p->>'account')::uuid
      and c.chronicle_id=realm and c.status<>'archived' for update;
    if not found then raise no_data_found; end if;
    select n.name into label from public.npcs n where n.id=target and n.chronicle_id=realm
      and (n.status='published' or p->'score'='null'::jsonb) for share;
    if not found then raise no_data_found; end if;
    select l.id into revision from vm_private.trust_log l where l.pc_id=sheet and l.npc_id=target
      order by l.changed_at desc,l.id desc limit 1;
    if not (p ? 'revision') or revision is distinct from (p->>'revision')::uuid then raise sqlstate 'PT409'; end if;
    if not (p ? 'score') or coalesce(p->>'reason','') !~ '[^[:space:]]'
      or coalesce(p#>>'{actor,id}','')='' or coalesce(p#>>'{actor,name}','')='' then raise invalid_parameter_value; end if;
    select t.score into prior from vm_private.trust t where t.pc_id=sheet and t.npc_id=target;
    if p->'score'='null'::jsonb then
      delete from vm_private.trust where pc_id=sheet and npc_id=target;
      if not found then raise no_data_found; end if;
    else
      score_value:=(p->>'score')::smallint;
      insert into vm_private.trust(pc_id,npc_id,score) values(sheet,target,score_value)
        on conflict(pc_id,npc_id) do update set score=excluded.score;
    end if;
    insert into vm_private.trust_log(pc_id,npc_id,npc_name,previous,score,reason,narrator_id,narrator_name,changed_at)
      values(sheet,target,label,prior,score_value,trim(p->>'reason'),p#>>'{actor,id}',p#>>'{actor,name}',clock_timestamp());
    return '{"ok":true}';
  end if;
  result:=vm_private.vm_portal(op,p);
  if op='read' and sheet is not null and p->>'npc' is null then
    result:=result||jsonb_build_object('affinities',coalesce((
      select jsonb_agg(jsonb_build_object('id',n.id,'name',n.name,'status',n.status,'score',t.score,
        'revision',(select l.id from vm_private.trust_log l where l.pc_id=sheet and l.npc_id=n.id
          order by l.changed_at desc,l.id desc limit 1)) order by n.name,n.id)
      from public.npcs n left join vm_private.trust t on t.npc_id=n.id and t.pc_id=sheet
      where n.chronicle_id=realm and (n.status='published' or t.score is not null)
    ),'[]'::jsonb),'affinityHistory',coalesce((
      select jsonb_agg(jsonb_build_object('name',l.npc_name,'score',l.score,'previous',l.previous,
        'at',l.changed_at,'author',coalesce(l.narrator_name,a.username),'reason',l.reason) order by l.changed_at desc)
      from vm_private.trust_log l left join public.profiles a on a.id=l.changed_by where l.pc_id=sheet
    ),'[]'::jsonb));
  end if;
  return result;
end $$;
revoke all on function public.vm_portal(text,jsonb) from public,anon,authenticated;
grant execute on function public.vm_portal(text,jsonb) to service_role;
