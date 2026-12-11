import "server-only";
import type { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export const TRANSCRIPT_BUCKET = "narration-transcripts";

export type NarrationCatalogKind = "npc" | "scene";
export type NarrationTicket = Database["public"]["Tables"]["narration_tickets"]["Row"];

export interface NarrationCatalogEntry {
  id: string;
  name: string;
  description: string | null;
  isAvailable: boolean;
}

export const NARRATION_CATALOG_TABLE = {
  npc: "narration_npcs",
  scene: "narration_scenes",
} as const satisfies Record<NarrationCatalogKind, string>;

export async function listNarrationCatalog(
  supabase: SupabaseClient,
  kind: NarrationCatalogKind,
): Promise<NarrationCatalogEntry[]> {
  const { data } = await supabase
    .from(NARRATION_CATALOG_TABLE[kind])
    .select("id, name, description, is_available")
    .order("sort_order")
    .order("name");

  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    isAvailable: row.is_available,
  }));
}

export async function listNarrationTickets(supabase: SupabaseClient, limit = 200): Promise<NarrationTicket[]> {
  const { data } = await supabase
    .from("narration_tickets")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}
