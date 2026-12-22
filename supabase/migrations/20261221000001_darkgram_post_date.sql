-- A data narrativa ordena o feed sem alterar o instante real de criação.
alter table public.social_posts add column post_date timestamptz
  check (post_date >= timestamptz '0001-01-01 UTC' and post_date < timestamptz '10000-01-01 UTC');
alter table public.social_posts add column feed_at timestamptz
  generated always as (coalesce(post_date, created_at)) stored not null;
create index social_posts_feed_at on public.social_posts (chronicle_id, feed_at desc, id desc);
grant update(post_date) on public.social_posts to authenticated;

create function public.dg_guard_post_date() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.profile_id is distinct from dg_actor() and
    ((tg_op = 'INSERT' and new.post_date is not null) or
     (tg_op = 'UPDATE' and new.post_date is distinct from old.post_date)) then
    raise exception 'Selecione o perfil autor da publicação' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger dg_guard_post_date before insert or update of post_date on public.social_posts
  for each row execute function public.dg_guard_post_date();

-- A criação, a mídia e a data ficam na mesma transação, sob as políticas do autor.
create function public.create_dated_social_post(
  p_profile_id uuid, p_caption text, p_media jsonb, p_post_date timestamptz,
  p_tagged uuid[] default '{}', p_location_id uuid default null, p_location_name text default null
) returns uuid language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  post_id uuid;
begin
  post_id := create_social_post(p_profile_id,p_caption,p_media,p_tagged,p_location_id,p_location_name);
  update social_posts set post_date = p_post_date where id = post_id;
  if not found then raise exception 'Não foi possível definir a data da publicação.'; end if;
  return post_id;
end $$;
revoke execute on function public.create_dated_social_post(uuid,text,jsonb,timestamptz,uuid[],uuid,text) from public, anon;
grant execute on function public.create_dated_social_post(uuid,text,jsonb,timestamptz,uuid[],uuid,text) to authenticated;
