-- Dados privados fora da API REST. Somente as funções abaixo acessam as tabelas.
create schema vm_private;
revoke all on schema vm_private from public, anon, authenticated;

create function vm_private.owns(pc uuid, realm uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists(select 1 from public.characters c where c.id=pc and c.owner_id=auth.uid()
    and c.chronicle_id=realm and c.status <> 'archived')
$$;

create function vm_private.visible_pc(pc uuid, realm uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists(select 1 from public.characters c join public.public_characters v on v.id=c.id
    where c.id=pc and c.chronicle_id=realm)
$$;

create table vm_private.whispers (
  id uuid primary key default gen_random_uuid(),
  title text not null check(length(trim(title)) between 1 and 140),
  category text not null check(category in ('Rumor','Fofoca','Acontecimento','Comunicado','Desaparecimento','Movimentação')),
  summary text not null check(length(trim(summary)) between 1 and 500),
  body text not null check(length(trim(body)) between 1 and 30000),
  status text not null check(status in ('draft','published','archived')),
  pinned boolean not null default false,
  published_at timestamptz,
  editor uuid references public.profiles(id) on delete set null,
  demo boolean not null default false
);
alter table vm_private.whispers enable row level security;

create function public.vm_whispers(op text, p jsonb)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, vm_private, pg_temp as $$
declare
  actor uuid := auth.uid();
  realm uuid := (select id from public.chronicles where slug='vermillion');
  staff_role text := (select role::text from public.chronicle_memberships where user_id=actor and chronicle_id=realm);
  result jsonb;
  item uuid := nullif(p->>'id','')::uuid;
  live boolean := p->>'status'='published';
begin
  if actor is null or realm is null or op is null or p is null then raise insufficient_privilege; end if;
  if op in ('recent','history') then
    select jsonb_agg(q) into result from (
      select id, title, category, summary, published_at, pinned,
        case when op='history' then body end as body
      from whispers where status='published' and published_at<=now()
      order by pinned desc,published_at desc,id limit case when op='recent' then 3 end
    ) q;
    return coalesce(result,'[]');
  end if;
  if staff_role is distinct from 'admin' then raise insufficient_privilege; end if;
  if op='manage' then
    return coalesce((select jsonb_agg(w order by w.pinned desc,w.published_at desc) from whispers w),'[]');
  elsif op='delete' then
    delete from whispers where id=item;
  elsif op='save' then
    if item is null then
      insert into whispers(title,category,summary,body,status,pinned,published_at,editor)
      values(p->>'title',p->>'category',p->>'summary',p->>'body',p->>'status',(p->>'pinned')::boolean,
        case when live then now() end,actor);
    else
      update whispers set title=p->>'title',category=p->>'category',summary=p->>'summary',body=p->>'body',
        status=p->>'status',pinned=(p->>'pinned')::boolean,editor=actor,
        published_at=case when live and status<>'published' then now() else published_at end where id=item;
    end if;
  else raise invalid_parameter_value;
  end if;
  if not found then raise no_data_found; end if;
  return 'true';
  raise invalid_parameter_value;
end $$;
revoke all on function public.vm_whispers(text,jsonb) from public, anon;
grant execute on function public.vm_whispers(text,jsonb) to authenticated;
