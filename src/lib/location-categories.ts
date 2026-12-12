/**
 * Sub-abas de Locais no Códice — as mesmas categorias do "Guia de Locais"
 * do Discord. Lista fixa em código (o banco tem o check igual).
 */
export const LOCATION_CATEGORIES = {
  ruas: { label: "Ruas de Londres", description: "Vias, praças, becos e cantos da cidade a céu aberto." },
  estabelecimentos: { label: "Estabelecimentos", description: "Lojas, cafés, hotéis e negócios do dia a dia — e da noite." },
  "vida-noturna": { label: "Vida noturna", description: "Bares, clubes e casas de entretenimento depois do anoitecer." },
  instituicoes: { label: "Instituições", description: "Hospitais, igrejas, museus e órgãos públicos." },
  clandestinos: { label: "Clandestinos", description: "Endereços que operam longe dos olhos das autoridades." },
  residenciais: { label: "Residenciais", description: "Onde se mora em Londres, região por região." },
} as const;

export type LocationCategory = keyof typeof LOCATION_CATEGORIES;

export const LOCATION_CATEGORY_ORDER: LocationCategory[] = ["ruas", "estabelecimentos", "vida-noturna", "instituicoes", "clandestinos", "residenciais"];

export function isLocationCategory(value: string): value is LocationCategory {
  return value in LOCATION_CATEGORIES;
}

/** Rótulos sugeridos para a ficha (o Conselho pode usar outros). */
export const LOCATION_FACT_LABELS = [
  "Localização",
  "Domínio",
  "Autoridade territorial",
  "Proprietário",
  "Proprietária",
  "Responsável",
  "Categoria",
  "Horário",
  "Acesso",
  "Padrão residencial",
] as const;

export interface LocationFact {
  label: string;
  value: string;
}

export function parseFacts(value: unknown): LocationFact[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((f): f is LocationFact => !!f && typeof f === "object" && typeof f.label === "string" && typeof f.value === "string")
    .map((f) => ({ label: f.label, value: f.value }));
}

export const LOCATION_BUCKET = "locations";
export const MAX_LOCATION_SUMMARY = 4000;

/** URL pública de uma imagem do bucket `locations` (público, sem assinatura). */
export function locationImageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return `${base}/storage/v1/object/public/${LOCATION_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`;
}
