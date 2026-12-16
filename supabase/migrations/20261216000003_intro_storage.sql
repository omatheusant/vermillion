insert into storage.buckets(id, name, public, allowed_mime_types)
values ('intro-trailers', 'intro-trailers', true, array['video/mp4', 'video/webm']);

create policy intro_admin_upload on storage.objects for insert to authenticated
with check (
  bucket_id = 'intro-trailers'
  and name ~ '^[0-9a-f-]{36}\.(mp4|webm)$'
  and exists (
    select 1 from public.chronicle_memberships m join public.chronicles c on c.id = m.chronicle_id
    where m.user_id = (select auth.uid()) and c.slug = 'vermillion' and m.role = 'admin'
  )
);
