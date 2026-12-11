/**
 * Arte de cada clã/linhagem em `public/clans/` (3:4, ver tabela em
 * docs/design/redesign-plan.md §16). Usada no seletor de clã do Abraço,
 * no Códice e na landing. Enquanto o arquivo não existir, quem usa a
 * imagem mostra um placeholder com a inicial — nunca imagem quebrada.
 */
const SPECIAL: Record<string, string> = {
  caitiff: "caitiff",
  thin_blood: "sangue-ralo",
};

export function clanImageUrl(idOrLineage: string): string {
  const slug = SPECIAL[idOrLineage] ?? idOrLineage.replace(/_/g, "-");
  return `/clans/${slug}.webp`;
}
