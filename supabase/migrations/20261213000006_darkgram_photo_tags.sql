-- Darkgram: marcar pessoas na foto ao postar (pedido de 2026-12-12).
-- Separado das @menções da legenda: a marcação é uma lista de perfis
-- ligada ao post, mostrada sobre a imagem, e só vale para perfis que o
-- autor SEGUE. A regra mora no banco (função + policy), nunca no client.

alter type social_notification_kind add value if not exists 'tag';

create table social_photo_tags (
  post_id uuid not null references social_posts(id) on delete cascade,
  profile_id uuid not null references social_profiles(id) on delete cascade,
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);

create index idx_social_photo_tags_profile on social_photo_tags(profile_id, created_at desc);

alter table social_photo_tags enable row level security;

create policy social_photo_tags_select on social_photo_tags for select using (is_chronicle_member(chronicle_id));

-- Marcar: quem age como o autor do post, só perfis que o autor segue.
create policy social_photo_tags_insert on social_photo_tags for insert
  with check (
    exists (
      select 1
      from social_posts p
      join social_follows f on f.follower_id = p.profile_id and f.followed_id = social_photo_tags.profile_id
      where p.id = social_photo_tags.post_id
        and p.chronicle_id = social_photo_tags.chronicle_id
        and can_act_as_profile(p.profile_id)
    )
  );

-- Desmarcar: o autor do post, a própria pessoa marcada ou a staff.
create policy social_photo_tags_delete on social_photo_tags for delete
  using (
    can_act_as_profile(profile_id)
    or is_chronicle_staff(chronicle_id)
    or exists (select 1 from social_posts p where p.id = post_id and can_act_as_profile(p.profile_id))
  );

-- Notificação "marcou você numa foto".
create or replace function social_photo_tag_notify()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_author uuid;
begin
  select profile_id into v_author from social_posts where id = new.post_id;
  if v_author is not null and v_author <> new.profile_id then
    insert into social_notifications (chronicle_id, recipient_profile_id, actor_profile_id, kind, post_id)
    values (new.chronicle_id, new.profile_id, v_author, 'tag', new.post_id);
  end if;
  return new;
end;
$$;

create trigger trg_social_photo_tags_notify after insert on social_photo_tags
  for each row execute function social_photo_tag_notify();

-- create_social_post ganha as marcações (post, imagens e marcações juntos,
-- ADR 0007). p_tagged tem default: chamadas antigas continuam valendo.
drop function if exists create_social_post(uuid, text, jsonb);

create or replace function create_social_post(
  p_profile_id uuid,
  p_caption text,
  p_media jsonb,
  p_tagged uuid[] default '{}'
)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_chronicle uuid;
  v_post uuid;
  v_count int := coalesce(jsonb_array_length(p_media), 0);
  v_item jsonb;
  v_pos int := 0;
  v_tagged uuid[] := array(select distinct t from unnest(coalesce(p_tagged, '{}')) as t where t <> p_profile_id);
begin
  if not can_act_as_profile(p_profile_id) then
    raise exception 'Você não pode postar como este perfil.' using errcode = '42501';
  end if;
  if v_count < 1 or v_count > 3 then
    raise exception 'Um post precisa de 1 a 3 imagens.' using errcode = 'P0001';
  end if;
  if cardinality(v_tagged) > 20 then
    raise exception 'Dá para marcar até 20 pessoas.' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from unnest(v_tagged) as t
    where not exists (select 1 from social_follows f where f.follower_id = p_profile_id and f.followed_id = t)
  ) then
    raise exception 'Só dá para marcar perfis que você segue.' using errcode = 'P0001';
  end if;

  select chronicle_id into v_chronicle from social_profiles where id = p_profile_id;

  insert into social_posts (chronicle_id, profile_id, caption)
  values (v_chronicle, p_profile_id, nullif(trim(p_caption), ''))
  returning id into v_post;

  for v_item in select * from jsonb_array_elements(p_media) loop
    if (v_item->>'path') is null or split_part(v_item->>'path', '/', 1) <> p_profile_id::text then
      raise exception 'Imagem inválida.' using errcode = 'P0001';
    end if;
    insert into social_post_media (chronicle_id, post_id, position, storage_path, width, height)
    values (v_chronicle, v_post, v_pos, v_item->>'path', (v_item->>'width')::int, (v_item->>'height')::int);
    v_pos := v_pos + 1;
  end loop;

  insert into social_photo_tags (post_id, profile_id, chronicle_id)
  select v_post, t, v_chronicle from unnest(v_tagged) as t;

  return v_post;
end;
$$;
