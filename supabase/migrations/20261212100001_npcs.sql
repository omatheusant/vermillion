-- NPCs da crônica — cadastro do Conselho e verbete público no Códice.
--
-- Separação público × narradores (pedido explícito, 2026-12-12):
-- RLS do Postgres protege LINHAS, não colunas. Por isso nada que seja só
-- dos narradores mora em `npcs`:
--   npcs                 → verbete público (lido por qualquer visitante
--                          quando status = 'published')
--   npc_private_details  → seções "só narradores" e origem do texto
--                          (staff-only, 1:1 com npcs)
--   npc_notes / entries  → notas dos narradores em cards com thread
--                          (staff-only, mesmo formato das notas de ficha)
-- Salvar mexe em npcs + npc_private_details de uma vez: função
-- save_npc (ADR 0007, nunca duas chamadas sequenciais do client).

create table npcs (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) between 1 and 120),
  role text check (role is null or length(role) <= 200),
  -- Grupo do NPC no Códice (Corte, Mortais, Domínios...). Lista fixa em
  -- código (src/lib/npc-groups.ts), como as categorias do Acervo.
  npc_group text not null default 'outros',
  clan_id text references reference_clans(id) on delete set null,
  domain text check (domain is null or length(domain) <= 200),
  quote text check (quote is null or length(quote) <= 600),
  -- [{ "title": text, "body": text }] — só as seções públicas.
  public_sections jsonb not null default '[]'::jsonb check (jsonb_typeof(public_sections) = 'array'),
  portrait_path text,
  gallery_paths text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published')),
  sort_order integer not null default 0,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_npcs_public on npcs(status, npc_group, sort_order, name);

create trigger trg_npcs_updated_at before update on npcs
  for each row execute function set_updated_at();

create table npc_private_details (
  npc_id uuid primary key references npcs(id) on delete cascade,
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  -- [{ "title": text, "body": text }] — seções só dos narradores.
  private_sections jsonb not null default '[]'::jsonb check (jsonb_typeof(private_sections) = 'array'),
  -- Tópico de origem no Discord (importação), nunca exibido ao público.
  source_url text,
  updated_at timestamptz not null default now()
);

create trigger trg_npc_private_details_updated_at before update on npc_private_details
  for each row execute function set_updated_at();

create type npc_note_category as enum ('secret', 'hook', 'mechanics', 'general');

create table npc_notes (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  npc_id uuid not null references npcs(id) on delete cascade,
  author_id uuid references profiles(id) on delete set null,
  category npc_note_category not null default 'general',
  title text,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_npc_notes_npc on npc_notes(npc_id, created_at desc);

create trigger trg_npc_notes_updated_at before update on npc_notes
  for each row execute function set_updated_at();

create table npc_note_entries (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references chronicles(id) on delete cascade,
  note_id uuid not null references npc_notes(id) on delete cascade,
  author_id uuid references profiles(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

create index idx_npc_note_entries_note on npc_note_entries(note_id, created_at asc);

-- ---------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------

alter table npcs enable row level security;
alter table npc_private_details enable row level security;
alter table npc_notes enable row level security;
alter table npc_note_entries enable row level security;

-- Visitante (inclusive anônimo) lê só o verbete publicado; staff lê tudo.
create policy npcs_select_public on npcs for select
  using (status = 'published' or is_chronicle_staff(chronicle_id));

create policy npcs_write_staff on npcs for all
  using (is_chronicle_staff(chronicle_id))
  with check (is_chronicle_staff(chronicle_id));

create policy npc_private_details_staff_only on npc_private_details for all
  using (is_chronicle_staff(chronicle_id))
  with check (is_chronicle_staff(chronicle_id));

create policy npc_notes_staff_only on npc_notes for all
  using (is_chronicle_staff(chronicle_id))
  with check (is_chronicle_staff(chronicle_id));

create policy npc_note_entries_staff_only on npc_note_entries for all
  using (is_chronicle_staff(chronicle_id))
  with check (is_chronicle_staff(chronicle_id));

-- ---------------------------------------------------------------
-- save_npc — cria ou atualiza o verbete e a parte privada juntos.
-- SECURITY INVOKER: as policies acima continuam valendo (só staff).
-- ---------------------------------------------------------------

create or replace function save_npc(
  p_npc_id uuid,
  p_chronicle_id uuid,
  p_public jsonb,
  p_private_sections jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_id uuid := coalesce(p_npc_id, gen_random_uuid());
begin
  if not is_chronicle_staff(p_chronicle_id) then
    raise exception 'Apenas narradores podem salvar NPCs.' using errcode = '42501';
  end if;

  if jsonb_typeof(coalesce(p_private_sections, '[]'::jsonb)) <> 'array' then
    raise exception 'Seções privadas inválidas.' using errcode = 'P0001';
  end if;

  insert into npcs (
    id, chronicle_id, slug, name, role, npc_group, clan_id, domain, quote,
    public_sections, portrait_path, gallery_paths, status, sort_order, created_by
  ) values (
    v_id,
    p_chronicle_id,
    p_public->>'slug',
    p_public->>'name',
    nullif(trim(p_public->>'role'), ''),
    coalesce(nullif(p_public->>'npc_group', ''), 'outros'),
    nullif(p_public->>'clan_id', ''),
    nullif(trim(p_public->>'domain'), ''),
    nullif(trim(p_public->>'quote'), ''),
    coalesce(p_public->'public_sections', '[]'::jsonb),
    nullif(p_public->>'portrait_path', ''),
    coalesce(array(select jsonb_array_elements_text(p_public->'gallery_paths')), '{}'),
    coalesce(nullif(p_public->>'status', ''), 'draft'),
    coalesce((p_public->>'sort_order')::int, 0),
    auth.uid()
  )
  on conflict (id) do update set
    slug = excluded.slug,
    name = excluded.name,
    role = excluded.role,
    npc_group = excluded.npc_group,
    clan_id = excluded.clan_id,
    domain = excluded.domain,
    quote = excluded.quote,
    public_sections = excluded.public_sections,
    portrait_path = excluded.portrait_path,
    gallery_paths = excluded.gallery_paths,
    status = excluded.status,
    sort_order = excluded.sort_order;

  insert into npc_private_details (npc_id, chronicle_id, private_sections)
  values (v_id, p_chronicle_id, coalesce(p_private_sections, '[]'::jsonb))
  on conflict (npc_id) do update set private_sections = excluded.private_sections;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------
-- Storage: retratos dos NPCs. Bucket público (o Códice mostra sem URL
-- assinada); paths com UUID, e só staff escreve.
-- Convenção: npcs/{npc_id}/{arquivo}.webp
-- ---------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('npcs', 'npcs', true)
on conflict (id) do nothing;

create policy npcs_storage_write_staff on storage.objects for all
  using (
    bucket_id = 'npcs'
    and exists (
      select 1 from chronicle_memberships
      where user_id = auth.uid() and role in ('storyteller', 'admin')
    )
  )
  with check (
    bucket_id = 'npcs'
    and exists (
      select 1 from chronicle_memberships
      where user_id = auth.uid() and role in ('storyteller', 'admin')
    )
  );
