-- Notas privadas de staff sobre uma ficha específica (não sobre o
-- jogador em geral — ver player_notes, migration 20261122120001) —
-- pedido explícito: anotações por personagem, organizadas como cards,
-- nunca visíveis ao dono da ficha. Mesma forma de RLS staff-only que
-- player_notes; chronicle_id denormalizado para manter a policy
-- simples (sem precisar de subquery via characters a cada select).

create table character_notes (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  character_id uuid not null references characters(id) on delete cascade,
  author_id uuid references profiles(id) on delete set null,
  title text,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_character_notes_character on character_notes(character_id, created_at desc);

create trigger trg_character_notes_updated_at before update on character_notes
  for each row execute function set_updated_at();

alter table character_notes enable row level security;

create policy character_notes_staff_only on character_notes for all
  using (is_chronicle_staff(chronicle_id))
  with check (is_chronicle_staff(chronicle_id));
