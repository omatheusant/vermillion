-- Preserve the Discord option IDs referenced by tickets, even when names change.
alter table public.narration_npcs add column npc_id uuid unique references public.npcs(id) on delete cascade;
create unique index npc_name_per_chronicle on public.npcs(chronicle_id,lower(trim(name)));

update public.npcs set name='Viktor Volkov',slug='viktor-volkov'
where name='Sylas Crane' and chronicle_id=(select id from public.chronicles where slug='vermillion');

-- Existing Discord-only entries remain available there without publishing a profile.
insert into public.npcs(chronicle_id,name,slug,status)
select c.id,d.name,'harry-hakerran','draft'
from public.narration_npcs d join public.chronicles c on c.slug='vermillion'
where d.name='Harry Hakerran' and not exists(
  select from public.npcs n where n.chronicle_id=c.id and n.name=d.name
);

with legacy as (
  select id,regexp_replace(regexp_replace(replace(name,' “Rust”',''),
    '^(Dame|Father) ',''),' [(][^()]+[)]$','') as label
  from public.narration_npcs
)
update public.narration_npcs d set npc_id=n.id,name=left(n.name,100)
from legacy l join public.npcs n on lower(trim(n.name))=lower(trim(l.label))
join public.chronicles c on n.chronicle_id=c.id and c.slug='vermillion'
where d.id=l.id;

insert into public.narration_npcs(npc_id,name,is_available)
select n.id,left(n.name,100),n.status='published' from public.npcs n
join public.chronicles c on c.id=n.chronicle_id and c.slug='vermillion'
where not exists(select from public.narration_npcs d where d.npc_id=n.id);

revoke insert,update,delete,truncate on public.narration_npcs from public,anon,authenticated;

create function vm_private.sync_discord_npc() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
  if exists(select from public.chronicles where id=new.chronicle_id and slug='vermillion') then
    insert into public.narration_npcs(npc_id,name,is_available)
      values(new.id,left(new.name,100),false)
    on conflict(npc_id) do update set name=excluded.name;
  end if;
  return new;
end $$;
revoke all on function vm_private.sync_discord_npc from public,anon,authenticated;
create trigger sync_discord_npc after insert or update of name on public.npcs
  for each row execute function vm_private.sync_discord_npc();

-- The authenticated portal writes the public profile and Discord settings atomically.
-- The existing catalog RPC owns the revision check, including Discord-only changes.
create or replace function public.vm_catalog(op text,p jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare result jsonb;
begin
  if p->>'kind'='npcs' then
    result:=vm_private.vm_catalog(op,p);
    -- A later portrait from the Acervo supersedes a Council crop. Preserve
    -- the previous revision for restoration. The nil UUID denotes the service.
    if op='catalogImage' and p->>'slot' in ('portrait','vampire') then
      perform pg_advisory_xact_lock(hashtextextended('npcs:'||(p->>'id')||':'||(p->>'slot'),0));
      insert into vm_private.codex_images(category,record_id,slot,label,original,previous,image,actor,username,restored)
        select category,record_id,slot,label,original,image,null,
          '00000000-0000-0000-0000-000000000000'::uuid,'Acervo',false
        from (select * from vm_private.codex_images
          where category='npcs' and record_id=p->>'id' and slot=p->>'slot'
          order by revision desc limit 1) last_edit
        where image is not null;
    elsif op='catalog' then
      return (select coalesce(jsonb_agg(row_data||jsonb_build_object(
        'discord',d.is_available,'discord_description',d.description) order by pos),'[]'::jsonb)
        from jsonb_array_elements(result) with ordinality as items(row_data,pos)
        join public.narration_npcs d on d.npc_id=(row_data->>'id')::uuid);
    elsif op='saveCatalog' and (p->'item') ? 'discord' then
      update public.narration_npcs set is_available=(p#>>'{item,discord}')::boolean,
        description=nullif(trim(p#>>'{item,discord_description}'),'')
        where npc_id=(p#>>'{item,id}')::uuid;
      if not found then raise no_data_found; end if;
    end if;
    return result;
  end if;
  if p->>'kind'='clans' then
    if op='catalog' then
      return vm_private.vm_catalog(op,p) || (select jsonb_agg(jsonb_build_object(
        'id',l.id,'name',l.name,'revision',l.xmin::text,'portraitOnly',true) order by l.name)
        from public.lineage_portraits l);
    elsif op='catalogImage' and p->>'id' in ('caitiff','thin_blood') then
      if p->>'slot' is distinct from 'portrait' then raise invalid_parameter_value; end if;
      update public.lineage_portraits l set portrait_path=p->>'path'
        where l.id=p->>'id' and l.xmin::text=p->>'revision';
      if not found then raise sqlstate 'PT409'; end if;
      return '{"ok":true}';
    elsif op='saveCatalog' and lower(p#>>'{item,id}') in ('caitiff','thin_blood') then
      raise invalid_parameter_value;
    end if;
  end if;
  return vm_private.vm_catalog(op,p);
end $$;
revoke all on function public.vm_catalog(text,jsonb) from public,anon,authenticated;
grant execute on function public.vm_catalog(text,jsonb) to service_role;
