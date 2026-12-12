/**
 * Grupos de NPC no Códice — mesmos fóruns "NPCS DA NOITE" do Discord de
 * onde vieram os primeiros registros. Lista fixa em código (como as
 * categorias do Acervo): crescer não exige migration.
 */
export const NPC_GROUPS = {
  corte: { label: "A Corte", description: "Os cargos da Corte do Príncipe de Londres." },
  camarilla: { label: "Camarilla", description: "Membros da Camarilla longe dos cargos da Corte." },
  dominios: { label: "Senhores dos Domínios", description: "Quem governa cada região da cidade." },
  representantes: { label: "Representantes dos Clãs", description: "A voz de cada clã perante a Corte." },
  independentes: { label: "Independentes", description: "Quem vive à margem das seitas e da Corte." },
  mortais: { label: "Mortais", description: "Humanos que cruzam o caminho dos Membros." },
  outros: { label: "Outros", description: "Figuras que não se encaixam nos demais grupos." },
} as const;

export type NpcGroup = keyof typeof NPC_GROUPS;

export const NPC_GROUP_ORDER: NpcGroup[] = ["corte", "camarilla", "dominios", "representantes", "independentes", "mortais", "outros"];

export function isNpcGroup(value: string): value is NpcGroup {
  return value in NPC_GROUPS;
}

export interface NpcSection {
  title: string;
  body: string;
}

/** Seção vinda do banco (jsonb) — descarta qualquer coisa fora do formato. */
export function parseSections(value: unknown): NpcSection[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((s): s is NpcSection => !!s && typeof s === "object" && typeof s.title === "string" && typeof s.body === "string")
    .map((s) => ({ title: s.title, body: s.body }));
}

export const NPC_BUCKET = "npcs";

/** URL pública de uma imagem do bucket `npcs` (bucket público, sem assinatura). */
export function npcImageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return `${base}/storage/v1/object/public/${NPC_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`;
}
