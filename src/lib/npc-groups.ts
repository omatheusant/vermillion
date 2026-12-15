export const NPC_GROUPS = {
  corte: { label: "A Corte", description: "Os cargos da Corte do Príncipe de Londres." },
  dominios: { label: "Senhores dos Domínios", description: "Quem governa cada região da cidade." },
  representantes: { label: "Representantes dos Clãs", description: "A voz de cada clã perante a Corte." },
  mortais: { label: "Mortais", description: "Humanos que cruzam o caminho dos Membros." },
  gerais: { label: "NPCs gerais", description: "Figuras que não se encaixam nos demais grupos." },
} as const;

export type NpcGroup = keyof typeof NPC_GROUPS;

export const NPC_GROUP_ORDER: NpcGroup[] = ["corte", "dominios", "representantes", "mortais", "gerais"];

export function isNpcGroup(value: string): value is NpcGroup {
  return Object.hasOwn(NPC_GROUPS, value);
}

/** Limite da descrição curta do NPC (igual ao check de npcs.summary). */
export const MAX_NPC_SUMMARY = 700;

export const NPC_BUCKET = "npcs";

/** URL pública de uma imagem do bucket `npcs` (bucket público, sem assinatura). */
export function npcImageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return `${base}/storage/v1/object/public/${NPC_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`;
}
