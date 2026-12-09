-- Notas de ficha (eventos de RP: pactos, investigações, conflitos) e
-- notas de jogador (comportamento/moderação) ganham categoria
-- colorida e viram threads: a nota original é o título do "caso", e
-- character_note_entries/player_note_entries são o log de
-- atualizações que staff vai acrescentando com o tempo — nunca
-- sobrescrevendo o que já foi escrito.

create type character_note_category as enum ('alliance', 'threat', 'investigation', 'general');
alter table character_notes add column category character_note_category not null default 'general';

create table character_note_entries (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  note_id uuid not null references character_notes(id) on delete cascade,
  author_id uuid references profiles(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);
create index idx_character_note_entries_note on character_note_entries(note_id, created_at asc);
alter table character_note_entries enable row level security;
create policy character_note_entries_staff_only on character_note_entries for all
  using (is_chronicle_staff(chronicle_id))
  with check (is_chronicle_staff(chronicle_id));

create type player_note_category as enum ('praise', 'warning', 'observation');
alter table player_notes add column category player_note_category not null default 'observation';

create table player_note_entries (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  note_id uuid not null references player_notes(id) on delete cascade,
  author_id uuid references profiles(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);
create index idx_player_note_entries_note on player_note_entries(note_id, created_at asc);
alter table player_note_entries enable row level security;
create policy player_note_entries_staff_only on player_note_entries for all
  using (is_chronicle_staff(chronicle_id))
  with check (is_chronicle_staff(chronicle_id));
