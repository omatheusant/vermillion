import "server-only";
import { createClient } from "@/lib/supabase/server";
import { npcImageUrl } from "@/lib/npc-groups";

// Mesmo armazenamento público do Códice, separado das pastas UUID dos NPCs.
export const CLAN_FOLDER = "clans";

export function clanPortraitPath(id: string) {
  return `${CLAN_FOLDER}/${id}.jpg`;
}

export function clanPortraitUrl(id: string, version: string) {
  const url = npcImageUrl(clanPortraitPath(id))!;
  return `${url}?v=${encodeURIComponent(version)}`;
}

export const CLAN_INDEX = CLAN_FOLDER + "/index.json";

// Somente o Conselho pode listar o bucket. O índice público contém apenas
// os nomes e versões dos retratos, sem dados da conta que fez o envio.
export function portraitVersions(files: { name: string; updated_at: string | null }[]) {
  return Object.fromEntries(files
    .filter((file) => /^[a-z0-9_-]+\.jpg$/.test(file.name))
    .map((file) => [file.name.slice(0, -4), file.updated_at ?? "1"]));
}

async function legacyPortraits(): Promise<Map<string, string>> {
  const portraits = new Map<string, string>();
  try {
    const response = await fetch(npcImageUrl(CLAN_INDEX)!, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return portraits;
    const versions = await response.json();
    for (const [id, version] of Object.entries(versions)) {
      if (typeof version === "string") portraits.set(id, clanPortraitUrl(id, version));
    }
  } catch {
    // O Códice continua disponível com as iniciais se o Storage estiver fora do ar.
  }
  return portraits;
}

export async function publicPortraits() {
  const db = await createClient();
  const [portraits, clans, lineages] = await Promise.all([
    legacyPortraits(),
    db.from("reference_clans").select("id,portrait_path"),
    db.from("lineage_portraits").select("id,portrait_path"),
  ]);
  for (const row of [...(clans.data ?? []), ...(lineages.data ?? [])]) {
    if (row.portrait_path) portraits.set(row.id, npcImageUrl(row.portrait_path)!);
    else if (row.portrait_path === "") portraits.delete(row.id);
  }
  return portraits;
}
