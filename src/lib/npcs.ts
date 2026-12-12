import "server-only";
import { createClient } from "@/lib/supabase/server";
import { resolveAuthorUsernames } from "@/lib/council";
import { isNpcGroup, npcImageUrl, parseSections, type NpcGroup, type NpcSection } from "@/lib/npc-groups";
import type { NpcNoteCategory } from "@/lib/note-categories";
import type { NoteRow } from "@/components/vermillion/note-board";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * Colunas do verbete público. Nada aqui é privado por construção: o que
 * é só dos narradores mora em npc_private_details e npc_notes, tabelas
 * que estas funções públicas nunca consultam.
 */
const PUBLIC_COLUMNS =
  "id, slug, name, role, npc_group, clan_id, domain, quote, public_sections, portrait_path, vampire_portrait_path, gallery_paths, status, sort_order, updated_at";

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
  sections: NpcSection[];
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
  public_sections: unknown;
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
    group: isNpcGroup(row.npc_group) ? row.npc_group : "outros",
    clanId: row.clan_id,
    clanName: row.clan_id ? (clans.get(row.clan_id) ?? null) : null,
    domain: row.domain,
    quote: row.quote,
    sections: parseSections(row.public_sections),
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
export async function getPublishedNpcs(): Promise<NpcCard[]> {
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
  privateSections: NpcSection[];
  sourceUrl: string | null;
  sortOrder: number;
  updatedAt: string;
}

export async function getCouncilNpc(supabase: Supabase, id: string): Promise<NpcCouncilDetail | null> {
  const [{ data }, { data: priv }, clans] = await Promise.all([
    supabase.from("npcs").select(PUBLIC_COLUMNS).eq("id", id).maybeSingle(),
    supabase.from("npc_private_details").select("private_sections, source_url").eq("npc_id", id).maybeSingle(),
    clanNames(supabase),
  ]);
  if (!data) return null;
  return {
    ...toProfile(data as NpcRow, clans),
    privateSections: parseSections(priv?.private_sections),
    sourceUrl: priv?.source_url ?? null,
    sortOrder: data.sort_order,
    updatedAt: data.updated_at,
  };
}

export async function getNpcNotes(supabase: Supabase, npcId: string): Promise<NoteRow<NpcNoteCategory>[]> {
  const { data: notes } = await supabase
    .from("npc_notes")
    .select("id, category, title, body, author_id, created_at")
    .eq("npc_id", npcId)
    .order("created_at", { ascending: false });

  if (!notes || notes.length === 0) return [];

  const { data: entries } = await supabase
    .from("npc_note_entries")
    .select("id, note_id, body, author_id, created_at")
    .in(
      "note_id",
      notes.map((n) => n.id),
    )
    .order("created_at", { ascending: true });

  const usernameById = await resolveAuthorUsernames(supabase, [
    ...notes.map((n) => n.author_id),
    ...(entries ?? []).map((e) => e.author_id),
  ]);
  const author = (id: string | null) => (id ? (usernameById.get(id) ?? "desconhecido") : "desconhecido");

  return notes.map((n) => ({
    id: n.id,
    category: n.category,
    title: n.title,
    body: n.body,
    authorUsername: author(n.author_id),
    created_at: n.created_at,
    entries: (entries ?? [])
      .filter((e) => e.note_id === n.id)
      .map((e) => ({ id: e.id, body: e.body, authorUsername: author(e.author_id), created_at: e.created_at })),
  }));
}

export async function getClanOptions(supabase: Supabase) {
  const { data } = await supabase.from("reference_clans").select("id, name").order("name");
  return data ?? [];
}
