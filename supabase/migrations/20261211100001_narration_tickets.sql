-- Bot de pedidos de narração no Discord (#solicitar-narração).
-- O jogador escolhe cenário (obrigatório) + NPC (opcional) + motivo, o
-- bot abre um canal privado e a staff assume/fecha por botões. Ao
-- fechar, o canal é apagado e o histórico vira um .txt no Storage,
-- consultável pelo Conselho em /app/conselho/narracoes.
--
-- O bot fala com o banco pela service-role (não há sessão de usuário
-- numa interação do Discord); RLS abaixo cobre só o painel web, onde o
-- papel de staff vem de chronicle_memberships (nunca do client).
-- Crônica é single-tenant (mesmo raciocínio de 20261209120001_waitlist.sql).

-- ---------------------------------------------------------------
-- Catálogo de NPCs e cenários disponíveis para pedido
-- ---------------------------------------------------------------

create table narration_npcs (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 100),
  description text check (description is null or length(description) <= 100),
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index uq_narration_npcs_name on narration_npcs (lower(trim(name)));

create trigger trg_narration_npcs_updated_at before update on narration_npcs
  for each row execute function set_updated_at();

create table narration_scenes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 100),
  description text check (description is null or length(description) <= 100),
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index uq_narration_scenes_name on narration_scenes (lower(trim(name)));

create trigger trg_narration_scenes_updated_at before update on narration_scenes
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------
-- Tickets
-- ---------------------------------------------------------------

create type narration_ticket_status as enum ('open', 'claimed', 'closed');

create table narration_tickets (
  id uuid primary key default gen_random_uuid(),
  discord_user_id text not null,
  discord_username text not null,
  -- FK + snapshot do nome: o histórico continua legível mesmo se o
  -- NPC/cenário for renomeado ou removido do catálogo depois.
  npc_id uuid references narration_npcs(id) on delete set null,
  npc_name text,
  scene_id uuid references narration_scenes(id) on delete set null,
  scene_name text not null,
  reason text not null check (length(reason) between 1 and 1000),
  status narration_ticket_status not null default 'open',
  channel_id text unique,
  claimed_by_discord_id text,
  claimed_by_username text,
  claimed_at timestamptz,
  closed_by_discord_id text,
  closed_by_username text,
  closed_at timestamptz,
  transcript_storage_path text,
  message_count integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Um pedido ativo por jogador, garantido pelo banco (mesmo espírito da
-- ADR 0002): dois cliques simultâneos no Discord nunca abrem dois canais.
create unique index uq_narration_tickets_one_active_per_user
  on narration_tickets (discord_user_id)
  where status <> 'closed';

create index idx_narration_tickets_created_at on narration_tickets (created_at desc);

create trigger trg_narration_tickets_updated_at before update on narration_tickets
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------
-- RLS — painel do Conselho
-- ---------------------------------------------------------------

alter table narration_npcs enable row level security;
alter table narration_scenes enable row level security;
alter table narration_tickets enable row level security;

create policy narration_npcs_staff_all on narration_npcs for all
  using (
    exists (
      select 1 from chronicle_memberships
      where user_id = auth.uid() and role in ('storyteller', 'admin')
    )
  )
  with check (
    exists (
      select 1 from chronicle_memberships
      where user_id = auth.uid() and role in ('storyteller', 'admin')
    )
  );

create policy narration_scenes_staff_all on narration_scenes for all
  using (
    exists (
      select 1 from chronicle_memberships
      where user_id = auth.uid() and role in ('storyteller', 'admin')
    )
  )
  with check (
    exists (
      select 1 from chronicle_memberships
      where user_id = auth.uid() and role in ('storyteller', 'admin')
    )
  );

-- Tickets: staff só lê pelo painel; abrir/assumir/fechar é do bot.
create policy narration_tickets_select_staff on narration_tickets for select
  using (
    exists (
      select 1 from chronicle_memberships
      where user_id = auth.uid() and role in ('storyteller', 'admin')
    )
  );

-- ---------------------------------------------------------------
-- RPC de abertura (lê catálogo + grava ticket numa transação só)
-- ---------------------------------------------------------------

-- Valida disponibilidade do NPC/cenário e grava o snapshot dos nomes.
-- Se o jogador já tem pedido ativo, o índice parcial acima dispara
-- unique_violation (23505), tratado pelo bot com mensagem amigável.
create or replace function open_narration_ticket(
  p_discord_user_id text,
  p_discord_username text,
  p_npc_id uuid,
  p_scene_id uuid,
  p_reason text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_scene_name text;
  v_npc_name text;
  v_ticket_id uuid;
begin
  select name into v_scene_name
  from narration_scenes
  where id = p_scene_id and is_available;

  if v_scene_name is null then
    raise exception 'Cenário indisponível.' using errcode = 'P0001';
  end if;

  if p_npc_id is not null then
    select name into v_npc_name
    from narration_npcs
    where id = p_npc_id and is_available;

    if v_npc_name is null then
      raise exception 'NPC indisponível.' using errcode = 'P0001';
    end if;
  end if;

  insert into narration_tickets (
    discord_user_id, discord_username, npc_id, npc_name, scene_id, scene_name, reason
  ) values (
    p_discord_user_id, p_discord_username, p_npc_id, v_npc_name, p_scene_id, v_scene_name, trim(p_reason)
  )
  returning id into v_ticket_id;

  return v_ticket_id;
end;
$$;

revoke execute on function open_narration_ticket(text, text, uuid, uuid, text) from public, anon, authenticated;
grant execute on function open_narration_ticket(text, text, uuid, uuid, text) to service_role;

-- ---------------------------------------------------------------
-- Storage privado para os históricos (.txt)
-- Convenção de path: {ticket_id}.txt
-- ---------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('narration-transcripts', 'narration-transcripts', false)
on conflict (id) do nothing;

create policy narration_transcripts_select_staff on storage.objects for select
  using (
    bucket_id = 'narration-transcripts'
    and exists (
      select 1 from chronicle_memberships
      where user_id = auth.uid() and role in ('storyteller', 'admin')
    )
  );

-- ---------------------------------------------------------------
-- Catálogo inicial (lista enviada pela mestra em 2026-12-11;
-- "Vincent Cross" vinha duplicado e entra uma vez só)
-- ---------------------------------------------------------------

insert into narration_npcs (name, sort_order) values
  ('Peregrine Leofric Vane', 1),
  ('Melissa Lockwood', 2),
  ('Bertolt Bane', 3),
  ('Cressida Blythe Fenwick', 4),
  ('Esmond Valentine Harcourt', 5),
  ('Salomé Inés Arriaga', 6),
  ('Eleanor Ashcombe', 7),
  ('Adrian Okafor', 8),
  ('Vivienne Laurent', 9),
  ('Samuel Whitlock', 10),
  ('Imani Clarke', 11),
  ('Rowan Mercer', 12),
  ('Safiya Rahman', 13),
  ('Noor Vale', 14),
  ('Dame Yasmin Aiko Farouk (Banu Haqim)', 15),
  ('Maeve Kincaid (Brujah)', 16),
  ('Kieran James Holt (Gangrel)', 17),
  ('Luca Alessandro Moretti (Hecata)', 18),
  ('Father Isaiah Nathaniel Beaumont (Lasombra)', 19),
  ('Dra. Lenora Evelyn Sloane (Malkavianos)', 20),
  ('Salomé Elisabeth Voss (Ministério)', 21),
  ('Evan Thomas Pritchard (Nosferatu)', 22),
  ('Sabine Amara Sterling (Ravnos)', 23),
  ('Noah James Whitlock (Salubri)', 24),
  ('Delphine Aurelia Montclair (Toreador)', 25),
  ('Dr. Lucian Morcant (Tzimisce)', 26),
  ('Victoire Madeleine de Varenne (Ventrue)', 27),
  ('Lea Lilith Evernight', 28),
  ('Declan James Shaw', 29),
  ('Malcolm “Rust” Kerrigan', 30),
  ('Raphael Raniero Palazzi', 31),
  ('Ren Alighieri', 32),
  ('Silas Edgar Rook', 33),
  ('Harry Hakerran', 34),
  ('Dr. Theodore Wren', 35),
  ('Vincent Cross', 36),
  ('Ana Harrow', 37);

insert into narration_scenes (name, sort_order) values
  ('Painted Alley', 1),
  ('Chinatown', 2),
  ('Esconderijo dos Nosferatu', 3),
  ('Blackwater Docks', 4),
  ('Restaurante Pallazi Noir', 5),
  ('Hotel The Sleeping Fox', 6),
  ('Lanchonete Cherry’s Diner', 7),
  ('Cafeteria Kissa Kage', 8),
  ('Beaumont Hotel', 9),
  ('Moretti & Co. Funeral Services', 10),
  ('Donnelly Boxing Club', 11),
  ('Livraria The Hollow Atlas', 12),
  ('The Midnight Veil', 13),
  ('Bordel The Dirty Rose', 14),
  ('Cassino Velvet Mausoleum', 15),
  ('Pub The Rusted Crown', 16),
  ('Clube Delphine Rouge', 17),
  ('St. Palazzi''s Hospital', 18),
  ('Igreja St. Jude''s Mission', 19),
  ('Hospital Aster House', 20),
  ('Delegacia Whitechapel Police Station', 21),
  ('The Red Stock', 22),
  ('Boate The Lavender Room', 23),
  ('The Silver Screen', 24);
