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

export interface NarrationTicketStats {
  open: number;
  claimed: number;
  closedLast7Days: number;
  total: number;
}

/** Números da visão geral do painel (contagens sem trazer as linhas). */
export async function getNarrationTicketStats(supabase: SupabaseClient): Promise<NarrationTicketStats> {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const count = (query: PromiseLike<{ count: number | null }>) => Promise.resolve(query).then((r) => r.count ?? 0);
  const base = () => supabase.from("narration_tickets").select("id", { count: "exact", head: true });

  const [open, claimed, closedLast7Days, total] = await Promise.all([
    count(base().eq("status", "open")),
    count(base().eq("status", "claimed")),
    count(base().eq("status", "closed").gte("closed_at", weekAgo)),
    count(base()),
  ]);
  return { open, claimed, closedLast7Days, total };
}
