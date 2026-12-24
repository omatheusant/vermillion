-- Immutable objects. Only the last revision of a still-public record is readable outside the Council.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('codex-images','codex-images',false,20971520,array['image/webp','image/png','image/jpeg']);

create table vm_private.codex_images (
  revision bigint generated always as identity primary key,
  category text not null,
  record_id text not null,
  slot text not null,
  label text not null,
  original text,
  previous text,
  image text,
  actor uuid not null,
  username text not null,
  changed_at timestamptz not null default clock_timestamp(),
  restored boolean not null
);
create index on vm_private.codex_images(category,record_id,slot,revision desc);
create index on vm_private.codex_images(image);
alter table vm_private.codex_images enable row level security;
revoke all on vm_private.codex_images from public,anon,authenticated;

create function vm_private.codex_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select from public.chronicle_memberships m join public.chronicles c on c.id=m.chronicle_id
    where m.user_id=auth.uid() and m.role='admin' and c.slug='vermillion');
$$;

create function vm_private.codex_visible(cat text, rid text, field text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case cat
    when 'clas' then field='portrait' and exists(select from public.reference_clans where id::text=rid)
    when 'condenados' then field='portrait' and exists(select from public.public_characters where id::text=rid)
    when 'npcs' then exists(select from public.npcs where id::text=rid and status='published'
      and (field in ('portrait','vampire') or (field like 'gallery:%' and substr(field,9)=any(gallery_paths))))
    when 'locais' then exists(select from public.locations where id::text=rid and status='published'
      and (field='cover' or (field like 'gallery:%' and substr(field,9)=any(gallery_paths))))
    when 'londres' then field='banner' and rid in ('camarilla-ankh','anarchs','sabbat','second-inquisition')
    else false end;
$$;

create function vm_private.codex_current(file_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select from vm_private.codex_images t where t.image=file_name
    and not exists(select from vm_private.codex_images newer
      where (newer.category,newer.record_id,newer.slot)=(t.category,t.record_id,t.slot)
        and newer.revision>t.revision)
    and vm_private.codex_visible(t.category,t.record_id,t.slot));
$$;
create policy codex_upload on storage.objects for insert to authenticated
  with check (bucket_id='codex-images' and vm_private.codex_admin()
    and name ~ ('^'||auth.uid()::text||'/[a-f0-9-]{36}\.(jpg|webp|png)$'));
create policy codex_read on storage.objects for select to anon,authenticated
  using (bucket_id='codex-images' and (vm_private.codex_admin() or vm_private.codex_current(name)));

create function public.vm_codex_images(op text,p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  cat text := p->>'category';
  rid text := p->>'id';
  field text := p->>'slot';
  actor_id uuid := auth.uid();
  prior vm_private.codex_images;
  first_image text;
  target text;
  file_name text;
begin
  if op='published' then
    return coalesce((select jsonb_agg(jsonb_build_object('id',record_id,'slot',slot,'image',image))
      from (select distinct on (record_id,slot) * from vm_private.codex_images
        where category=cat order by record_id,slot,revision desc) t
      where image is not null and vm_private.codex_visible(cat,record_id,slot)), '[]');
  end if;
  if not vm_private.codex_admin() then raise insufficient_privilege; end if;
  if op='history' then
    return coalesce((select jsonb_agg(to_jsonb(t) order by revision desc)
      from vm_private.codex_images t where category=cat and (rid is null or (record_id=rid and slot=field))), '[]');
  end if;
  if op not in ('save','restore') or op is null or not vm_private.codex_visible(cat,rid,field)
    then raise exception 'invalid slot'; end if;
  perform pg_advisory_xact_lock(hashtextextended(cat||':'||rid||':'||field,0));
  select * into prior from vm_private.codex_images where category=cat and record_id=rid and slot=field
    order by revision desc limit 1;
  if coalesce(prior.revision,0) is distinct from (p->>'revision')::bigint then raise exception 'stale revision'; end if;
  first_image := prior.original;
  if op='restore' then
    if prior.revision is null then raise exception 'missing original'; end if;
    if p->>'version'='0' then target := first_image;
    else
      select image into strict target from vm_private.codex_images where category=cat and record_id=rid
        and slot=field and revision=(p->>'version')::bigint;
    end if;
  else
    target := p->>'image';
    if target is null then raise exception 'missing upload'; end if;
    if prior.revision is null then first_image := p->>'original'; end if;
    foreach file_name in array array[target,case when prior.revision is null then first_image end] loop
      if file_name is not null and (split_part(file_name,'/',1) <> actor_id::text or not exists(
        select from storage.objects where bucket_id='codex-images' and name=file_name)
        or exists(select from vm_private.codex_images where image=file_name or original=file_name))
        then raise exception 'invalid upload'; end if;
    end loop;
  end if;
  insert into vm_private.codex_images(category,record_id,slot,label,original,previous,image,actor,username,restored)
    values(cat,rid,field,p->>'label',first_image,case when prior.revision is null then first_image else prior.image end,
      target,actor_id,coalesce((select username from public.profiles where id=actor_id),actor_id::text),op='restore');
  return 'true';
end;
$$;
revoke all on function public.vm_codex_images(text,jsonb) from public;
grant execute on function public.vm_codex_images(text,jsonb) to anon,authenticated;
