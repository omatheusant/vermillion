-- Notas privadas de staff sobre jogadores — pedido explícito do painel
-- do Conselho redesenhado: narradores/admins precisam guardar
-- anotações (histórico de jogo, acordos, avisos) por jogador, nunca
-- visíveis ao próprio jogador ou a qualquer visitante. Operação de
-- tabela única (insert/update/delete direto do client sob RLS) —
-- ADR 0007 só exige RPC para operações que tocam mais de uma tabela.

create table player_notes (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  subject_user_id uuid not null references profiles(id) on delete cascade,
  author_id uuid references profiles(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_player_notes_subject on player_notes(chronicle_id, subject_user_id, created_at desc);

create trigger trg_player_notes_updated_at before update on player_notes
  for each row execute function set_updated_at();

alter table player_notes enable row level security;

-- Só staff da crônica lê/escreve — nunca o próprio sujeito da nota,
-- nunca um visitante. Uma única policy ampla porque toda a tabela já é
-- staff-only por natureza (nada aqui é parcialmente público).
create policy player_notes_staff_only on player_notes for all
  using (is_chronicle_staff(chronicle_id))
  with check (is_chronicle_staff(chronicle_id));
