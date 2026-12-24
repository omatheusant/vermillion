import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isNpcGroup, npcImageUrl, type NpcGroup } from "@/lib/npc-groups";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * Colunas do cadastro público. O site dos jogadores só guarda o básico
 * (identidade, imagens, descrição curta); segredos dos NPCs vivem no site
 * dos narradores.
 */
const PUBLIC_COLUMNS =
  "id, slug, name, role, npc_group, clan_id, domain, quote, summary, portrait_path, vampire_portrait_path, gallery_paths, status, sort_order, updated_at";

export interface NpcCard {
  id: string;
  slug: string;
  name: string;
  role: string | null;
  group: NpcGroup;
  clanId: string | null;
  clanName: string | null;
  domain: string | null;
  portraitUrl: string | null;
  /** Arte vampírica (sangue, presas) que surge no hover. */
  vampirePortraitUrl: string | null;
  status: "draft" | "published";
}

export interface NpcPublicProfile extends NpcCard {
  quote: string | null;
  summary: string | null;
  galleryUrls: string[];
  portraitPath: string | null;
  vampirePortraitPath: string | null;
  galleryPaths: string[];
}

type NpcRow = {
  id: string;
  slug: string;
  name: string;
  role: string | null;
  npc_group: string;
  clan_id: string | null;
  domain: string | null;
  quote: string | null;
  summary: string | null;
  portrait_path: string | null;
  vampire_portrait_path: string | null;
  gallery_paths: string[];
  status: string;
};

async function clanNames(supabase: Supabase) {
  const { data } = await supabase.from("reference_clans").select("id, name");
  return new Map((data ?? []).map((c) => [c.id, c.name]));
}

function toProfile(row: NpcRow, clans: Map<string, string>): NpcPublicProfile {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    role: row.role,
    group: isNpcGroup(row.npc_group) ? row.npc_group : "gerais",
    clanId: row.clan_id,
    clanName: row.clan_id ? (clans.get(row.clan_id) ?? null) : null,
    domain: row.domain,
    quote: row.quote,
    summary: row.summary,
    portraitPath: row.portrait_path,
    vampirePortraitPath: row.vampire_portrait_path,
    vampirePortraitUrl: npcImageUrl(row.vampire_portrait_path),
    galleryPaths: row.gallery_paths ?? [],
    portraitUrl: npcImageUrl(row.portrait_path),
    galleryUrls: (row.gallery_paths ?? []).map((p) => npcImageUrl(p)).filter((u): u is string => !!u),
    status: row.status === "published" ? "published" : "draft",
  };
}

// ---------------------------------------------------------------
// Público (Códice)
// ---------------------------------------------------------------

/** NPCs publicados, na ordem do Conselho. `status` filtrado também aqui, além da RLS. */
export async function getPublishedNpcs(): Promise<NpcPublicProfile[]> {
  const supabase = await createClient();
  const [{ data }, clans] = await Promise.all([
    supabase.from("npcs").select(PUBLIC_COLUMNS).eq("status", "published").order("sort_order").order("name"),
    clanNames(supabase),
  ]);
  return (data ?? []).map((row) => toProfile(row as NpcRow, clans));
}

export async function getPublishedNpcBySlug(slug: string): Promise<NpcPublicProfile | null> {
  const supabase = await createClient();
  const [{ data }, clans] = await Promise.all([
    supabase.from("npcs").select(PUBLIC_COLUMNS).eq("slug", slug).eq("status", "published").maybeSingle(),
    clanNames(supabase),
  ]);
  return data ? toProfile(data as NpcRow, clans) : null;
}

// ---------------------------------------------------------------
// Conselho (staff — chamar só depois de requireCouncilStaff)
// ---------------------------------------------------------------

export async function getCouncilNpcs(supabase: Supabase): Promise<NpcCard[]> {
  const [{ data }, clans] = await Promise.all([
    supabase.from("npcs").select(PUBLIC_COLUMNS).order("sort_order").order("name"),
    clanNames(supabase),
  ]);
  return (data ?? []).map((row) => toProfile(row as NpcRow, clans));
}

export interface NpcCouncilDetail extends NpcPublicProfile {
  sortOrder: number;
  updatedAt: string;
}

export async function getCouncilNpc(supabase: Supabase, id: string): Promise<NpcCouncilDetail | null> {
  const [{ data }, clans] = await Promise.all([
    supabase.from("npcs").select(PUBLIC_COLUMNS).eq("id", id).maybeSingle(),
    clanNames(supabase),
  ]);
  if (!data) return null;
  return {
    ...toProfile(data as NpcRow, clans),
    sortOrder: data.sort_order,
    updatedAt: data.updated_at,
  };
}

export async function getClanOptions(supabase: Supabase) {
  const { data } = await supabase.from("reference_clans").select("id, name").order("name");
  return data ?? [];
}
