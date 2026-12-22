-- Keep historical receipts, but disable all outbound synchronization.
drop trigger if exists portal_character on public.characters;
drop trigger if exists portal_npc on public.npcs;
revoke execute on function public.portal_delivery(text[]) from service_role;
drop policy if exists npcs_write_staff on public.npcs;
drop policy if exists locations_write_staff on public.locations;
drop policy if exists npcs_storage_write_staff on storage.objects;
drop policy if exists locations_storage_write_staff on storage.objects;
revoke insert,update,delete on public.npcs,public.locations,public.reference_clans from anon,authenticated;

alter table public.reference_clans add column portrait_path text;

create function public.vm_catalog(op text,p jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare
  realm uuid := (select id from public.chronicles where slug='vermillion');
  k text := p->>'kind';
  item jsonb := p->'item';
  rev text := p->>'revision';
  result jsonb;
  n public.npcs;
  l public.locations;
  c public.reference_clans;
begin
  if realm is null then raise no_data_found; end if;
  if op='catalog' then
    -- Only public editorial fields. Never return authors or private notes.
    if k='npcs' then
      select jsonb_agg(jsonb_build_object('revision',x.xmin::text,'id',x.id,'name',x.name,
        'slug',x.slug,'gallery_count',cardinality(x.gallery_paths),'npc_group',x.npc_group,'role',x.role,'domain',x.domain,'clan_id',x.clan_id,
        'quote',x.quote,'summary',x.summary,'status',x.status,'sort_order',x.sort_order) order by x.name)
        into result from public.npcs x where chronicle_id=realm;
    elsif k='locations' then
      select jsonb_agg(jsonb_build_object('revision',x.xmin::text,'id',x.id,'name',x.name,
        'slug',x.slug,'gallery_count',cardinality(x.gallery_paths),'category',x.category,'area',x.area,'type_label',x.type_label,'facts',x.facts,
        'quote',x.quote,'summary',x.summary,'status',x.status,'sort_order',x.sort_order) order by x.name)
        into result from public.locations x where chronicle_id=realm;
    elsif k='clans' then
      select jsonb_agg((to_jsonb(x)-'created_at'-'portrait_path')||jsonb_build_object('revision',x.xmin::text) order by x.name)
        into result from public.reference_clans x;
    else raise invalid_parameter_value;
    end if;
    return coalesce(result,'[]');
  end if;
  if op='catalogImage' then
    if k='clans' and p->>'slot'='portrait' then
      update public.reference_clans x set portrait_path=coalesce(p->>'path','')
        where id=p->>'id' and x.xmin::text=rev;
    elsif k='npcs' then
      update public.npcs x set
        portrait_path=case when p->>'slot'='portrait' then p->>'path' else x.portrait_path end,
        vampire_portrait_path=case when p->>'slot'='vampire' then p->>'path' else x.vampire_portrait_path end,
        gallery_paths=case when p->>'slot'='gallery' then
          case when p->>'path' is null then '{}'::text[] else array_append(x.gallery_paths,p->>'path') end
          else x.gallery_paths end
        where id=(p->>'id')::uuid and x.chronicle_id=realm and x.xmin::text=rev;
    elsif k='locations' then
      update public.locations x set
        cover_path=case when p->>'slot'='portrait' then p->>'path' else x.cover_path end,
        gallery_paths=case when p->>'slot'='gallery' then
          case when p->>'path' is null then '{}'::text[] else array_append(x.gallery_paths,p->>'path') end
          else x.gallery_paths end
        where id=(p->>'id')::uuid and x.chronicle_id=realm and x.xmin::text=rev;
    else raise invalid_parameter_value;
    end if;
    if not found then raise sqlstate 'PT409'; end if;
    return '{"ok":true}';
  end if;
  if op is distinct from 'saveCatalog' then raise invalid_parameter_value; end if;
  if k='npcs' then
    n:=jsonb_populate_record(null::public.npcs,item);
    if rev is null then
      insert into public.npcs(id,chronicle_id,name,slug,npc_group,role,domain,clan_id,quote,summary,status,sort_order)
      values(n.id,realm,n.name,n.slug,n.npc_group,n.role,n.domain,n.clan_id,n.quote,n.summary,n.status,n.sort_order);
    else
      update public.npcs x set name=n.name,slug=n.slug,npc_group=n.npc_group,role=n.role,domain=n.domain,
        clan_id=n.clan_id,quote=n.quote,summary=n.summary,status=n.status,sort_order=n.sort_order
        where x.id=n.id and x.chronicle_id=realm and x.xmin::text=rev;
    end if;
  elsif k='locations' then
    l:=jsonb_populate_record(null::public.locations,item);
    if rev is null then
      insert into public.locations(id,chronicle_id,name,slug,category,area,type_label,facts,quote,summary,status,sort_order)
      values(l.id,realm,l.name,l.slug,l.category,l.area,l.type_label,l.facts,l.quote,l.summary,l.status,l.sort_order);
    else
      update public.locations x set name=l.name,slug=l.slug,category=l.category,area=l.area,type_label=l.type_label,
        facts=l.facts,quote=l.quote,summary=l.summary,status=l.status,sort_order=l.sort_order
        where x.id=l.id and x.chronicle_id=realm and x.xmin::text=rev;
    end if;
  elsif k='clans' then
    c:=jsonb_populate_record(null::public.reference_clans,item);
    if rev is null then
      insert into public.reference_clans(id,name,epithet,flavor_text,strengths_summary,bane_summary,compulsion_summary,
        disciplines,typical_affiliations,source_document,source_page)
      values(c.id,c.name,c.epithet,c.flavor_text,c.strengths_summary,c.bane_summary,c.compulsion_summary,
        c.disciplines,c.typical_affiliations,c.source_document,c.source_page);
    else
      update public.reference_clans x set name=c.name,epithet=c.epithet,flavor_text=c.flavor_text,
        strengths_summary=c.strengths_summary,bane_summary=c.bane_summary,compulsion_summary=c.compulsion_summary,
        disciplines=c.disciplines,typical_affiliations=c.typical_affiliations,source_document=c.source_document,
        source_page=c.source_page where x.id=c.id and x.xmin::text=rev;
    end if;
  else raise invalid_parameter_value;
  end if;
  if not found then raise sqlstate 'PT409'; end if;
  return '{"ok":true}';
end $$;
revoke all on function public.vm_catalog(text,jsonb) from public,anon,authenticated;
grant execute on function public.vm_catalog(text,jsonb) to service_role;
