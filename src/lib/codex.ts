import "server-only";
import { createClient } from "@/lib/supabase/server";

export interface CodexClan {
  id: string;
  name: string;
  portrait: string | null;
  epithet: string | null;
  flavorText: string | null;
  strengths: string | null;
  bane: string | null;
  disciplines: string[];
  affiliations: string[];
  sourceDocument: string | null;
  sourcePage: string | null;
}

/**
 * Clãs do Códice público. `reference_clans` tem leitura pública por RLS
 * (`reference_clans_select using (true)`) e todo registro carrega
 * `source_document` — o Códice só exibe o que está no banco, nunca texto
 * inventado (ADR 0001).
 */
export async function getCodexClans(): Promise<CodexClan[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reference_clans")
    .select(
      "id, name, portrait_path, epithet, flavor_text, strengths_summary, bane_summary, disciplines, typical_affiliations, source_document, source_page"
    )
    .order("name");

  return (data ?? []).map((clan) => ({
    id: clan.id,
    name: clan.name,
    portrait: clan.portrait_path,
    epithet: clan.epithet,
    flavorText: clan.flavor_text,
    strengths: clan.strengths_summary,
    bane: clan.bane_summary,
    disciplines: clan.disciplines ?? [],
    affiliations: clan.typical_affiliations ?? [],
    sourceDocument: clan.source_document,
    sourcePage: clan.source_page,
  }));
}

export const AFFILIATION_LABELS: Record<string, string> = {
  camarilla: "Camarilla",
  anarch: "Anarquistas",
  sabbat: "Sabá",
  independent: "Independente",
};
