import "server-only";
import { LINEAGE_LABELS } from "./v5-labels";
import { createClient } from "@/lib/supabase/server";

export interface CodexClan {
  id: string;
  name: string;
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
      "id, name, epithet, flavor_text, strengths_summary, bane_summary, disciplines, typical_affiliations, source_document, source_page"
    )
    .order("name");

  return (data ?? []).map((clan) => ({
    id: clan.id,
    name: clan.name,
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

// Entradas editoriais exclusivas do Códice. A seleção de clãs e a página inicial
// continuam consultando apenas reference_clans.
const withoutClan: CodexClan[] = [
  {
    id: "caitiff",
    name: LINEAGE_LABELS.caitiff,
    epithet: "Os órfãos do sangue",
    flavorText: `Há aqueles que despertam para a eternidade sem um nome que os proteja ou uma linhagem que os reivindique. Os Caitiff são os órfãos do sangue, criaturas cuja natureza escapa às antigas classificações da sociedade vampírica. Livres das heranças que moldam os demais, encontram na ausência de uma linhagem a oportunidade de construir o próprio destino.

Entretanto, entre aqueles que medem o valor de uma existência pela pureza de seu sangue, a liberdade pode ser uma condenação. Desprezados pelas antigas linhagens, precisam conquistar aquilo que outros recebem por herança. São filhos de uma eternidade que jamais os reconheceu como legítimos.`,
    disciplines: ["Três Disciplinas à escolha, sem afinidade de clã."],
    strengths: "Versatilidade sobrenatural, adaptação e liberdade no desenvolvimento de Disciplinas.",
    bane: "Não possuem Perdição de clã, mas enfrentam preconceito e custos maiores para desenvolver Disciplinas.",
    affiliations: ["anarch", "independent"],
    sourceDocument: "Crônica Vermillion",
    sourcePage: null,
  },
  {
    id: "thin_blood",
    name: LINEAGE_LABELS.thin_blood,
    epithet: "Os filhos do crepúsculo",
    flavorText: `Entre o último suspiro da humanidade e o primeiro despertar da imortalidade, existem aqueles que jamais atravessaram completamente a fronteira. Os Sangue-Ralo carregam uma vitae diluída, distante do poder das antigas gerações. Preservam vestígios da existência mortal e descobrem em seu próprio sangue possibilidades que desafiam os conhecimentos dos mais antigos feiticeiros.

Contudo, aquilo que os torna extraordinários também os condena. Considerados presságios da Gehenna, são perseguidos por aqueles que temem o enfraquecimento das antigas linhagens. Humanos demais para os monstros e monstruosos demais para os humanos, habitam uma fronteira onde nenhum dos dois mundos lhes oferece abrigo.`,
    disciplines: ["Alquimia do Sangue-Ralo", "Disciplinas temporárias através da Ressonância."],
    strengths: "Alquimia, adaptação sobrenatural e preservação de características humanas.",
    bane: "Vitae diluída, capacidades vampíricas limitadas e perseguição pelas antigas linhagens.",
    affiliations: ["anarch", "independent"],
    sourceDocument: "Crônica Vermillion",
    sourcePage: null,
  },
];

export async function getCodexDossiers() {
  const clans = await getCodexClans();
  return { entries: [...clans, ...withoutClan], clanCount: clans.length };
}

export const AFFILIATION_LABELS: Record<string, string> = {
  camarilla: "Camarilla",
  anarch: "Anarquistas",
  sabbat: "Sabá",
  independent: "Independente",
};
