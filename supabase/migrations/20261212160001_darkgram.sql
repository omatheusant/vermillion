-- Darkgram — rede social dos personagens (fase 1: perfis, posts, feed,
-- curtidas, comentários, seguidores). Plano: docs/design/rede-social.md.
--
-- Decisões (2026-12-12):
-- - só membros logados da crônica leem qualquer coisa;
-- - um perfil por personagem aprovado/publicado + perfis de NPC operados
--   pela staff; personagem arquivado vira memorial (somente leitura);
-- - posts entram na hora; staff remove qualquer conteúdo;
-- - no máximo 3 imagens por post (carrossel).

-- Membro (jogador ou staff) da crônica. Mesmo padrão de is_chronicle_staff.
create or replace function is_chronicle_member(p_chronicle_id uuid)
returns boolean
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select exists (
    select 1 from chronicle_memberships
    where chronicle_id = p_chronicle_id and user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------
-- Perfis
-- ---------------------------------------------------------------

create table social_profiles (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  character_id uuid unique references characters(id) on delete cascade,
  npc_id uuid unique references npcs(id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9._]{3,30}$'),
  display_name text not null check (length(trim(display_name)) between 1 and 60),
  bio text check (bio is null or length(bio) <= 300),
  avatar_path text,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_social_profile_owner check (num_nonnulls(character_id, npc_id) = 1)
);

create trigger trg_social_profiles_updated_at before update on social_profiles
  for each row execute function set_updated_at();

-- Quem pode agir como o perfil: dono do personagem ATIVO (aprovado ou
-- publicado — arquivado é memorial) ou staff, no caso de NPC.
create or replace function can_act_as_profile(p_profile_id uuid)
returns boolean
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select exists (
    select 1
    from social_profiles sp
    left join characters c on c.id = sp.character_id
    where sp.id = p_profile_id
      and (
        (sp.character_id is not null and c.owner_id = auth.uid() and c.status in ('approved', 'published'))
        or (sp.npc_id is not null and is_chronicle_staff(sp.chronicle_id))
      )
  );
$$;

-- Pode criar perfil para este personagem/NPC?
create or replace function can_create_social_profile(p_chronicle_id uuid, p_character_id uuid, p_npc_id uuid)
returns boolean
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select
    (p_character_id is not null and p_npc_id is null and exists (
      select 1 from characters c
      where c.id = p_character_id and c.chronicle_id = p_chronicle_id
        and c.owner_id = auth.uid() and c.status in ('approved', 'published')
    ))
    or
    (p_npc_id is not null and p_character_id is null and is_chronicle_staff(p_chronicle_id) and exists (
      select 1 from npcs n where n.id = p_npc_id and n.chronicle_id = p_chronicle_id
    ));
$$;

-- ---------------------------------------------------------------
-- Posts, mídias, curtidas, comentários, seguidores
-- (chronicle_id denormalizado: policies simples, sem subquery por linha)
-- ---------------------------------------------------------------

create table social_posts (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  profile_id uuid not null references social_profiles(id) on delete cascade,
  caption text check (caption is null or length(caption) <= 2200),
  -- Espelho no Discord (embed do bot). 'pending' até o envio terminar.
  discord_status text not null default 'pending' check (discord_status in ('pending', 'sent', 'failed', 'skipped')),
  discord_channel_id text,
  discord_message_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_social_posts_feed on social_posts(chronicle_id, created_at desc);
create index idx_social_posts_profile on social_posts(profile_id, created_at desc);

create trigger trg_social_posts_updated_at before update on social_posts
  for each row execute function set_updated_at();

create table social_post_media (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  post_id uuid not null references social_posts(id) on delete cascade,
  position smallint not null check (position between 0 and 2),
  storage_path text not null,
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  unique (post_id, position)
);

create table social_likes (
  post_id uuid not null references social_posts(id) on delete cascade,
  profile_id uuid not null references social_profiles(id) on delete cascade,
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);

create table social_comments (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  post_id uuid not null references social_posts(id) on delete cascade,
  profile_id uuid not null references social_profiles(id) on delete cascade,
  body text not null check (length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index idx_social_comments_post on social_comments(post_id, created_at asc);

create table social_follows (
  follower_id uuid not null references social_profiles(id) on delete cascade,
  followed_id uuid not null references social_profiles(id) on delete cascade,
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  constraint chk_social_follow_self check (follower_id <> followed_id)
);

create index idx_social_follows_followed on social_follows(followed_id);

-- ---------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------

alter table social_profiles enable row level security;
alter table social_posts enable row level security;
alter table social_post_media enable row level security;
alter table social_likes enable row level security;
alter table social_comments enable row level security;
alter table social_follows enable row level security;

-- Leitura: só membros da crônica.
create policy social_profiles_select on social_profiles for select using (is_chronicle_member(chronicle_id));
create policy social_posts_select on social_posts for select using (is_chronicle_member(chronicle_id));
create policy social_post_media_select on social_post_media for select using (is_chronicle_member(chronicle_id));
create policy social_likes_select on social_likes for select using (is_chronicle_member(chronicle_id));
create policy social_comments_select on social_comments for select using (is_chronicle_member(chronicle_id));
create policy social_follows_select on social_follows for select using (is_chronicle_member(chronicle_id));

-- Perfis: cria quem pode; edita quem age como o perfil; staff modera.
create policy social_profiles_insert on social_profiles for insert
  with check (can_create_social_profile(chronicle_id, character_id, npc_id));
create policy social_profiles_update on social_profiles for update
  using (can_act_as_profile(id) or is_chronicle_staff(chronicle_id))
  with check (can_act_as_profile(id) or is_chronicle_staff(chronicle_id));
create policy social_profiles_delete on social_profiles for delete
  using (is_chronicle_staff(chronicle_id));

-- Posts: criados pela função create_social_post; apaga o autor ou a staff.
-- O espelho do Discord é atualizado pelo servidor (service role).
create policy social_posts_insert on social_posts for insert
  with check (can_act_as_profile(profile_id) and is_chronicle_member(chronicle_id));
create policy social_posts_update on social_posts for update
  using (can_act_as_profile(profile_id))
  with check (can_act_as_profile(profile_id));
create policy social_posts_delete on social_posts for delete
  using (can_act_as_profile(profile_id) or is_chronicle_staff(chronicle_id));

create policy social_post_media_insert on social_post_media for insert
  with check (exists (select 1 from social_posts p where p.id = post_id and can_act_as_profile(p.profile_id)));

-- Curtidas e seguidores: só em nome de um perfil que o usuário opera.
create policy social_likes_insert on social_likes for insert
  with check (can_act_as_profile(profile_id) and is_chronicle_member(chronicle_id));
create policy social_likes_delete on social_likes for delete using (can_act_as_profile(profile_id));

create policy social_follows_insert on social_follows for insert
  with check (can_act_as_profile(follower_id) and is_chronicle_member(chronicle_id));
create policy social_follows_delete on social_follows for delete using (can_act_as_profile(follower_id));

-- Comentários: apaga o autor, o dono do post ou a staff.
create policy social_comments_insert on social_comments for insert
  with check (can_act_as_profile(profile_id) and is_chronicle_member(chronicle_id));
create policy social_comments_delete on social_comments for delete
  using (
    can_act_as_profile(profile_id)
    or is_chronicle_staff(chronicle_id)
    or exists (select 1 from social_posts p where p.id = post_id and can_act_as_profile(p.profile_id))
  );

-- ---------------------------------------------------------------
-- create_social_post — post + mídias juntos (ADR 0007)
-- p_media: [{ "path": text, "width": int, "height": int }], 1 a 3 itens,
-- sempre dentro da pasta do próprio perfil no bucket.
-- ---------------------------------------------------------------

create or replace function create_social_post(p_profile_id uuid, p_caption text, p_media jsonb)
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
begin
  if not can_act_as_profile(p_profile_id) then
    raise exception 'Você não pode postar como este perfil.' using errcode = '42501';
  end if;
  if v_count < 1 or v_count > 3 then
    raise exception 'Um post precisa de 1 a 3 imagens.' using errcode = 'P0001';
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

  return v_post;
end;
$$;

-- ---------------------------------------------------------------
-- Storage: bucket privado `social`. Caminho: {profile_id}/{arquivo}.
-- Leitura só de membros; escrita só por quem age como o perfil da pasta.
-- ---------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('social', 'social', false)
on conflict (id) do nothing;

create policy social_storage_select on storage.objects for select
  using (
    bucket_id = 'social'
    and exists (select 1 from chronicle_memberships where user_id = auth.uid())
  );

create policy social_storage_insert on storage.objects for insert
  with check (
    bucket_id = 'social'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and can_act_as_profile(((storage.foldername(name))[1])::uuid)
  );

create policy social_storage_delete on storage.objects for delete
  using (
    bucket_id = 'social'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and (
      can_act_as_profile(((storage.foldername(name))[1])::uuid)
      or exists (
        select 1 from social_profiles sp
        where sp.id = ((storage.foldername(name))[1])::uuid and is_chronicle_staff(sp.chronicle_id)
      )
    )
  );

-- ---------------------------------------------------------------
-- Discord: canal onde o bot publica os posts do Darkgram.
-- ---------------------------------------------------------------

alter table discord_bot_settings add column darkgram_channel_id text;
