-- Arte vampírica do NPC (sangue, presas): o retrato principal é a versão
-- "humana" e esta surge por cima numa animação de hover, no Códice e no
-- Conselho (pedido do usuário, 2026-12-12). Opcional: mortais não têm.

alter table npcs add column vampire_portrait_path text;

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
    public_sections, portrait_path, vampire_portrait_path, gallery_paths, status, sort_order, created_by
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
    nullif(p_public->>'vampire_portrait_path', ''),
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
    vampire_portrait_path = excluded.vampire_portrait_path,
    gallery_paths = excluded.gallery_paths,
    status = excluded.status,
    sort_order = excluded.sort_order;

  insert into npc_private_details (npc_id, chronicle_id, private_sections)
  values (v_id, p_chronicle_id, coalesce(p_private_sections, '[]'::jsonb))
  on conflict (npc_id) do update set private_sections = excluded.private_sections;

  return v_id;
end;
$$;
