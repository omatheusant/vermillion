-- NPCs simplificados (decisão de 2026-12-12): os segredos dos NPCs agora
-- vivem no site dos narradores (Acervo). Aqui fica só o cadastro base —
-- identidade, imagens e uma descrição curta sem spoilers.
--
-- • npcs.summary substitui as seções públicas longas (public_sections),
--   que saem da tabela em 20261213000005 (junto com o deploy do código
--   novo): a API pública não pode continuar servindo texto que agora
--   conta como spoiler. Backup local feito antes.
-- • save_npc(uuid, uuid, jsonb) grava só `npcs`. npc_private_details, npc_notes e
--   npc_note_entries deixam de ser usadas pelo app; continuam no banco,
--   staff-only, até o Conselho confirmar que o Acervo tem tudo.

alter table npcs add column summary text check (summary is null or length(summary) <= 700);

create or replace function save_npc(
  p_npc_id uuid,
  p_chronicle_id uuid,
  p_npc jsonb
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

  insert into npcs (
    id, chronicle_id, slug, name, role, npc_group, clan_id, domain, quote, summary,
    portrait_path, vampire_portrait_path, gallery_paths, status, sort_order, created_by
  ) values (
    v_id,
    p_chronicle_id,
    p_npc->>'slug',
    p_npc->>'name',
    nullif(trim(p_npc->>'role'), ''),
    coalesce(nullif(p_npc->>'npc_group', ''), 'outros'),
    nullif(p_npc->>'clan_id', ''),
    nullif(trim(p_npc->>'domain'), ''),
    nullif(trim(p_npc->>'quote'), ''),
    nullif(trim(p_npc->>'summary'), ''),
    nullif(p_npc->>'portrait_path', ''),
    nullif(p_npc->>'vampire_portrait_path', ''),
    coalesce(array(select jsonb_array_elements_text(p_npc->'gallery_paths')), '{}'),
    coalesce(nullif(p_npc->>'status', ''), 'draft'),
    coalesce((p_npc->>'sort_order')::int, 0),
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
    summary = excluded.summary,
    portrait_path = excluded.portrait_path,
    vampire_portrait_path = excluded.vampire_portrait_path,
    gallery_paths = excluded.gallery_paths,
    status = excluded.status,
    sort_order = excluded.sort_order;

  return v_id;
end;
$$;
