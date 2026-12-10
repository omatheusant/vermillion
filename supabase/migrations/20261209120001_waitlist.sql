-- Lista de espera pré-abertura (RPG abre em janeiro/2027): formulário
-- público (sem conta) coletando email + usuário do Discord. Servidor
-- do Discord é fechado até a abertura — o convite real vai por email
-- na data de abertura; o usuário do Discord serve só pra staff
-- reconhecer quem é quem quando a pessoa entrar no servidor.

create table waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  discord_username text not null,
  created_at timestamptz not null default now()
);

-- Email único — evita duplicata do mesmo interessado se ele enviar o
-- formulário de novo (o server action trata o erro de duplicidade com
-- uma mensagem amigável, não um 500).
create unique index uq_waitlist_entries_email on waitlist_entries (lower(email));

alter table waitlist_entries enable row level security;

-- Qualquer visitante pode se inscrever (formulário público, sem
-- login) — nunca lê de volta, só insere.
create policy waitlist_entries_insert_anyone on waitlist_entries for insert
  with check (true);

-- Só staff (narrador/admin) consegue ver a lista — crônica é
-- single-tenant, então o check não precisa de chronicle_id específico.
create policy waitlist_entries_select_staff on waitlist_entries for select
  using (
    exists (
      select 1 from chronicle_memberships m
      where m.user_id = auth.uid() and m.role in ('storyteller', 'admin')
    )
  );
