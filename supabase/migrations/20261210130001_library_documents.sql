-- O Acervo — documentos/tutoriais autorais do Vermillion para os
-- jogadores (nunca o corebook/players_guide originais, ver CLAUDE.md
-- "Regras inegociáveis"). Categorias (rótulo, ícone, descrição) seguem
-- fixas em código (src/lib/library.ts) — aqui só guardamos os slugs
-- associados em `categories`, validados pela Zod na server action,
-- não por um enum do Postgres (a lista pode crescer sem migration).
-- Crônica é single-tenant (mesmo raciocínio da waitlist,
-- 20261209120001_waitlist.sql): staff não precisa de chronicle_id.

create table library_documents (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text,
  description text,
  categories text[] not null default '{}',
  pdf_storage_path text not null,
  cover_storage_path text,
  page_count integer,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_library_documents_updated_at before update on library_documents
  for each row execute function set_updated_at();

alter table library_documents enable row level security;

-- Qualquer membro da crônica (jogador ou staff) lê o Acervo.
create policy library_documents_select_members on library_documents for select
  using (
    exists (select 1 from chronicle_memberships where user_id = auth.uid())
  );

-- Só staff (narrador/admin) cria, edita ou remove volumes.
create policy library_documents_write_staff on library_documents for all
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

-- Storage privado para o PDF + capa opcional. Convenção de path:
-- library/{document_id}/documento.pdf e library/{document_id}/capa.{ext}
-- (mesmo espírito de media/{owner_id}/..., 20261116120009_storage.sql).
insert into storage.buckets (id, name, public)
values ('library', 'library', false)
on conflict (id) do nothing;

create policy library_storage_select_members on storage.objects for select
  using (
    bucket_id = 'library'
    and exists (select 1 from chronicle_memberships where user_id = auth.uid())
  );

create policy library_storage_write_staff on storage.objects for all
  using (
    bucket_id = 'library'
    and exists (
      select 1 from chronicle_memberships
      where user_id = auth.uid() and role in ('storyteller', 'admin')
    )
  )
  with check (
    bucket_id = 'library'
    and exists (
      select 1 from chronicle_memberships
      where user_id = auth.uid() and role in ('storyteller', 'admin')
    )
  );
