-- Locais da crônica (pedido de 2026-12-12): aba "Locais" no Códice, com as
-- mesmas sub-abas do "Guia de Locais" do Discord, e cadastro no Conselho.
-- Site dos jogadores: só informação sem spoilers (ficha + descrição de
-- ambiente). Nada aqui é privado — tudo publicado é lido por visitantes.

create table locations (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) between 1 and 160),
  -- Sub-aba no Códice (lista fixa em src/lib/location-categories.ts).
  category text not null check (category in ('ruas', 'estabelecimentos', 'vida-noturna', 'instituicoes', 'clandestinos', 'residenciais')),
  -- Região (Residenciais são agrupados por ela). Um local com name = area
  -- é a apresentação da região.
  area text check (area is null or length(area) <= 120),
  type_label text check (type_label is null or length(type_label) <= 160),
  summary text check (summary is null or length(summary) <= 4000),
  -- [{ "label": text, "value": text }] — Localização, Horário, Acesso...
  facts jsonb not null default '[]'::jsonb check (jsonb_typeof(facts) = 'array'),
  quote text check (quote is null or length(quote) <= 600),
  cover_path text,
  gallery_paths text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published')),
  sort_order integer not null default 0,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_locations_public on locations(status, category, area, sort_order, name);

create trigger trg_locations_updated_at before update on locations
  for each row execute function set_updated_at();

alter table locations enable row level security;

create policy locations_select_public on locations for select
  using (status = 'published' or is_chronicle_staff(chronicle_id));

create policy locations_write_staff on locations for all
  using (is_chronicle_staff(chronicle_id))
  with check (is_chronicle_staff(chronicle_id));

-- Storage: imagens dos locais. Bucket público (o Códice mostra sem URL
-- assinada); só staff escreve. Convenção: {location_id}/{arquivo}.webp
insert into storage.buckets (id, name, public)
values ('locations', 'locations', true)
on conflict (id) do nothing;

create policy locations_storage_write_staff on storage.objects for all
  using (
    bucket_id = 'locations'
    and exists (select 1 from chronicle_memberships where user_id = auth.uid() and role in ('storyteller', 'admin'))
  )
  with check (
    bucket_id = 'locations'
    and exists (select 1 from chronicle_memberships where user_id = auth.uid() and role in ('storyteller', 'admin'))
  );

-- ---------------------------------------------------------------
-- Darkgram: local opcional na foto, como no Instagram. Ou um local do
-- Códice (location_id) ou um nome livre (location_name), nunca os dois.
-- ---------------------------------------------------------------

alter table social_posts
  add column location_id uuid references locations(id) on delete set null,
  add column location_name text check (location_name is null or length(trim(location_name)) between 1 and 100),
  add constraint chk_social_post_location_one check (num_nonnulls(location_id, location_name) <= 1);

drop function if exists create_social_post(uuid, text, jsonb, uuid[]);

create or replace function create_social_post(
  p_profile_id uuid,
  p_caption text,
  p_media jsonb,
  p_tagged uuid[] default '{}',
  p_location_id uuid default null,
  p_location_name text default null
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
  v_location_name text := nullif(trim(p_location_name), '');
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
  if p_location_id is not null then
    v_location_name := null;
    if not exists (select 1 from locations where id = p_location_id and status = 'published') then
      raise exception 'Local não encontrado.' using errcode = 'P0001';
    end if;
  end if;

  select chronicle_id into v_chronicle from social_profiles where id = p_profile_id;

  insert into social_posts (chronicle_id, profile_id, caption, location_id, location_name)
  values (v_chronicle, p_profile_id, nullif(trim(p_caption), ''), p_location_id, v_location_name)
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
