create or replace function vm_private.codex_visible(cat text, rid text, field text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case cat
    when 'clas' then field='portrait' and (
      exists(select from public.reference_clans where id::text=rid)
      or exists(select from public.lineage_portraits where id=rid)
    )
    when 'condenados' then field='portrait' and exists(select from public.public_characters where id::text=rid)
    when 'npcs' then exists(select from public.npcs where id::text=rid and status='published'
      and (field in ('portrait','vampire') or (field like 'gallery:%' and substr(field,9)=any(gallery_paths))))
    when 'locais' then exists(select from public.locations where id::text=rid and status='published'
      and (field='cover' or (field like 'gallery:%' and substr(field,9)=any(gallery_paths))))
    when 'londres' then field='banner' and rid in ('camarilla-ankh','anarchs','sabbat','second-inquisition')
    else false end;
$$;
