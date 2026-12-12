-- Darkgram, fase 3 (docs/design/rede-social.md): @menções com notificação,
-- #tags indexadas e estatísticas para a staff. Extração feita no banco
-- (triggers), nunca confiando em listas montadas pelo client.

alter type social_notification_kind add value if not exists 'mention';

-- ---------------------------------------------------------------
-- #tags
-- ---------------------------------------------------------------

create table social_post_tags (
  post_id uuid not null references social_posts(id) on delete cascade,
  tag text not null check (tag ~ '^[[:alnum:]_]{1,50}$'),
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, tag)
);

create index idx_social_post_tags_tag on social_post_tags(chronicle_id, tag, created_at desc);

alter table social_post_tags enable row level security;
create policy social_post_tags_select on social_post_tags for select using (is_chronicle_member(chronicle_id));

-- Tags e menções de um texto (minúsculas, sem repetição).
create or replace function social_extract(p_text text, p_prefix text)
returns setof text
language sql
immutable
as $$
  select distinct lower(m[1])
  from regexp_matches(coalesce(p_text, ''), '(?:^|[^[:alnum:]_.@#])' || p_prefix || '([[:alnum:]_.]{1,50})', 'g') as m
$$;

-- ---------------------------------------------------------------
-- Triggers: tags do post e notificações de menção
-- ---------------------------------------------------------------

create or replace function social_post_after_insert()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into social_post_tags (post_id, tag, chronicle_id)
  select new.id, rtrim(t, '.'), new.chronicle_id
  from social_extract(new.caption, '#') as t
  where rtrim(t, '.') ~ '^[[:alnum:]_]{1,50}$'
  on conflict do nothing;

  insert into social_notifications (chronicle_id, recipient_profile_id, actor_profile_id, kind, post_id)
  select new.chronicle_id, sp.id, new.profile_id, 'mention', new.id
  from social_extract(new.caption, '@') as h
  join social_profiles sp on sp.handle = rtrim(h, '.') and sp.chronicle_id = new.chronicle_id
  where sp.id <> new.profile_id;

  return new;
end;
$$;

create or replace function social_comment_mentions()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into social_notifications (chronicle_id, recipient_profile_id, actor_profile_id, kind, post_id, comment_id)
  select new.chronicle_id, sp.id, new.profile_id, 'mention', new.post_id, new.id
  from social_extract(new.body, '@') as h
  join social_profiles sp on sp.handle = rtrim(h, '.') and sp.chronicle_id = new.chronicle_id
  where sp.id <> new.profile_id
    -- o dono do post já recebe a notificação de comentário
    and sp.id <> (select profile_id from social_posts where id = new.post_id);
  return new;
end;
$$;

create trigger trg_social_posts_after_insert after insert on social_posts
  for each row execute function social_post_after_insert();
create trigger trg_social_comments_mentions after insert on social_comments
  for each row execute function social_comment_mentions();

-- Posts que já existiam ganham suas tags.
insert into social_post_tags (post_id, tag, chronicle_id)
select p.id, rtrim(t, '.'), p.chronicle_id
from social_posts p, social_extract(p.caption, '#') as t
where rtrim(t, '.') ~ '^[[:alnum:]_]{1,50}$'
on conflict do nothing;

-- ---------------------------------------------------------------
-- Estatísticas para a staff (um JSON só; recusa quem não é staff)
-- ---------------------------------------------------------------

create or replace function darkgram_stats(p_chronicle_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
stable
as $$
declare
  v jsonb;
begin
  if not is_chronicle_staff(p_chronicle_id) then
    raise exception 'Apenas narradores veem as estatísticas.' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'profiles', (select count(*) from social_profiles where chronicle_id = p_chronicle_id),
    'npc_profiles', (select count(*) from social_profiles where chronicle_id = p_chronicle_id and npc_id is not null),
    'posts', (select count(*) from social_posts where chronicle_id = p_chronicle_id),
    'posts_7d', (select count(*) from social_posts where chronicle_id = p_chronicle_id and created_at > now() - interval '7 days'),
    'comments', (select count(*) from social_comments where chronicle_id = p_chronicle_id),
    'likes', (select count(*) from social_likes where chronicle_id = p_chronicle_id),
    'follows', (select count(*) from social_follows where chronicle_id = p_chronicle_id),
    'stories_active', (select count(*) from social_stories where chronicle_id = p_chronicle_id and expires_at > now()),
    'reports_open', (select count(*) from social_reports where chronicle_id = p_chronicle_id and status = 'open'),
    'discord_failed', (select count(*) from social_posts where chronicle_id = p_chronicle_id and discord_status = 'failed'),
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'posts', d.posts, 'comments', d.comments) order by d.day), '[]'::jsonb)
      from (
        select g.day::date as day,
          (select count(*) from social_posts p where p.chronicle_id = p_chronicle_id and p.created_at::date = g.day::date) as posts,
          (select count(*) from social_comments c where c.chronicle_id = p_chronicle_id and c.created_at::date = g.day::date) as comments
        from generate_series(current_date - 13, current_date, interval '1 day') as g(day)
      ) d
    ),
    'top_profiles', (
      select coalesce(jsonb_agg(t order by t.score desc), '[]'::jsonb) from (
        select sp.handle, sp.display_name,
          (select count(*) from social_posts p where p.profile_id = sp.id and p.created_at > now() - interval '30 days') as posts,
          (select count(*) from social_likes l join social_posts p on p.id = l.post_id where p.profile_id = sp.id and l.created_at > now() - interval '30 days') as likes_received,
          (select count(*) from social_follows f where f.followed_id = sp.id) as followers,
          (select count(*) from social_posts p where p.profile_id = sp.id and p.created_at > now() - interval '30 days') * 3
            + (select count(*) from social_likes l join social_posts p on p.id = l.post_id where p.profile_id = sp.id and l.created_at > now() - interval '30 days') as score
        from social_profiles sp
        where sp.chronicle_id = p_chronicle_id
        order by score desc
        limit 8
      ) t where t.score > 0
    ),
    'top_tags', (
      select coalesce(jsonb_agg(jsonb_build_object('tag', tag, 'posts', n) order by n desc), '[]'::jsonb) from (
        select tag, count(*) as n from social_post_tags
        where chronicle_id = p_chronicle_id and created_at > now() - interval '30 days'
        group by tag order by n desc limit 10
      ) x
    )
  ) into v;
  return v;
end;
$$;

grant execute on function darkgram_stats(uuid) to authenticated;

-- Tags em alta para o Explorar (qualquer membro).
create or replace function darkgram_trending_tags(p_chronicle_id uuid, p_limit int default 12)
returns table (tag text, posts bigint)
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select tag, count(*) from social_post_tags
  where chronicle_id = p_chronicle_id and is_chronicle_member(p_chronicle_id)
    and created_at > now() - interval '14 days'
  group by tag order by count(*) desc, max(created_at) desc
  limit least(p_limit, 30);
$$;

grant execute on function darkgram_trending_tags(uuid, int) to authenticated;
