-- Darkgram, fase 2 (docs/design/rede-social.md): stories de 24 h com
-- visualizações, notificações no site e denúncias para a staff.

-- ---------------------------------------------------------------
-- Stories
-- ---------------------------------------------------------------

create table social_stories (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  profile_id uuid not null references social_profiles(id) on delete cascade,
  storage_path text not null,
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  caption text check (caption is null or length(caption) <= 200),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);

create index idx_social_stories_active on social_stories(chronicle_id, expires_at desc);
create index idx_social_stories_profile on social_stories(profile_id, created_at asc);

create table social_story_views (
  story_id uuid not null references social_stories(id) on delete cascade,
  viewer_profile_id uuid not null references social_profiles(id) on delete cascade,
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (story_id, viewer_profile_id)
);

alter table social_stories enable row level security;
alter table social_story_views enable row level security;

-- Membros veem stories ainda no ar; o dono e a staff veem também os expirados.
create policy social_stories_select on social_stories for select
  using (
    is_chronicle_member(chronicle_id)
    and (expires_at > now() or can_act_as_profile(profile_id) or is_chronicle_staff(chronicle_id))
  );

-- Criar: em nome de um perfil operado, com a imagem na pasta desse perfil.
create policy social_stories_insert on social_stories for insert
  with check (
    can_act_as_profile(profile_id)
    and is_chronicle_member(chronicle_id)
    and split_part(storage_path, '/', 1) = profile_id::text
  );

create policy social_stories_delete on social_stories for delete
  using (can_act_as_profile(profile_id) or is_chronicle_staff(chronicle_id));

-- Visualizações: registra quem viu em nome de um perfil operado; lê a lista
-- quem é dono do story (ou a staff), e cada um sabe o que já viu.
create policy social_story_views_insert on social_story_views for insert
  with check (can_act_as_profile(viewer_profile_id) and is_chronicle_member(chronicle_id));

create policy social_story_views_select on social_story_views for select
  using (
    can_act_as_profile(viewer_profile_id)
    or is_chronicle_staff(chronicle_id)
    or exists (select 1 from social_stories s where s.id = story_id and can_act_as_profile(s.profile_id))
  );

-- ---------------------------------------------------------------
-- Notificações (geradas pelo banco, nunca pelo client)
-- ---------------------------------------------------------------

create type social_notification_kind as enum ('like', 'comment', 'follow');

create table social_notifications (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  recipient_profile_id uuid not null references social_profiles(id) on delete cascade,
  actor_profile_id uuid not null references social_profiles(id) on delete cascade,
  kind social_notification_kind not null,
  post_id uuid references social_posts(id) on delete cascade,
  comment_id uuid references social_comments(id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index idx_social_notifications_recipient on social_notifications(recipient_profile_id, created_at desc);

alter table social_notifications enable row level security;

create policy social_notifications_select on social_notifications for select
  using (can_act_as_profile(recipient_profile_id));

-- Só marcar como lida.
create policy social_notifications_update on social_notifications for update
  using (can_act_as_profile(recipient_profile_id))
  with check (can_act_as_profile(recipient_profile_id));

create or replace function social_notify()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_recipient uuid;
begin
  if tg_table_name = 'social_likes' then
    select profile_id into v_recipient from social_posts where id = new.post_id;
    if v_recipient is not null and v_recipient <> new.profile_id then
      insert into social_notifications (chronicle_id, recipient_profile_id, actor_profile_id, kind, post_id)
      values (new.chronicle_id, v_recipient, new.profile_id, 'like', new.post_id);
    end if;
  elsif tg_table_name = 'social_comments' then
    select profile_id into v_recipient from social_posts where id = new.post_id;
    if v_recipient is not null and v_recipient <> new.profile_id then
      insert into social_notifications (chronicle_id, recipient_profile_id, actor_profile_id, kind, post_id, comment_id)
      values (new.chronicle_id, v_recipient, new.profile_id, 'comment', new.post_id, new.id);
    end if;
  elsif tg_table_name = 'social_follows' then
    insert into social_notifications (chronicle_id, recipient_profile_id, actor_profile_id, kind)
    values (new.chronicle_id, new.followed_id, new.follower_id, 'follow');
  end if;
  return new;
end;
$$;

-- Descurtir/deixar de seguir apaga a notificação correspondente.
create or replace function social_unnotify()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_table_name = 'social_likes' then
    delete from social_notifications where kind = 'like' and post_id = old.post_id and actor_profile_id = old.profile_id;
  elsif tg_table_name = 'social_follows' then
    delete from social_notifications where kind = 'follow' and recipient_profile_id = old.followed_id and actor_profile_id = old.follower_id;
  end if;
  return old;
end;
$$;

create trigger trg_social_likes_notify after insert on social_likes for each row execute function social_notify();
create trigger trg_social_comments_notify after insert on social_comments for each row execute function social_notify();
create trigger trg_social_follows_notify after insert on social_follows for each row execute function social_notify();
create trigger trg_social_likes_unnotify after delete on social_likes for each row execute function social_unnotify();
create trigger trg_social_follows_unnotify after delete on social_follows for each row execute function social_unnotify();

-- ---------------------------------------------------------------
-- Denúncias
-- ---------------------------------------------------------------

create type social_report_target as enum ('post', 'comment', 'story', 'profile');
create type social_report_reason as enum ('ooc', 'inappropriate', 'harassment', 'spam', 'other');
create type social_report_status as enum ('open', 'resolved', 'dismissed');

create table social_reports (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  reporter_id uuid not null references profiles(id) on delete cascade,
  target_kind social_report_target not null,
  target_id uuid not null,
  reason social_report_reason not null,
  details text check (details is null or length(details) <= 1000),
  status social_report_status not null default 'open',
  resolution text check (resolution is null or length(resolution) <= 500),
  resolved_by uuid references profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_social_reports_open on social_reports(chronicle_id, status, created_at desc);
-- Uma denúncia aberta por pessoa e alvo.
create unique index uq_social_reports_open on social_reports(reporter_id, target_kind, target_id) where status = 'open';

alter table social_reports enable row level security;

create policy social_reports_insert on social_reports for insert
  with check (reporter_id = auth.uid() and is_chronicle_member(chronicle_id));

create policy social_reports_select on social_reports for select
  using (reporter_id = auth.uid() or is_chronicle_staff(chronicle_id));

create policy social_reports_update on social_reports for update
  using (is_chronicle_staff(chronicle_id))
  with check (is_chronicle_staff(chronicle_id));
