export const categories = [
  "Rumor",
  "Fofoca",
  "Acontecimento",
  "Comunicado",
  "Desaparecimento",
  "Movimentação",
] as const;
export type Whisper = {
  id: string;
  title: string;
  summary: string;
  body: string;
  category: (typeof categories)[number];
  pinned: boolean;
  published_at: string | null;
  status: string;
  demo?: boolean;
  editor?: string;
};
export type Person = { id: string; name: string; photo?: string | null };
export type Fields = Record<string, string | boolean | number>;
export const dateText = (s: string) =>
  new Date(s).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  });

export const relations = [
  "Aliado",
  "Amigo",
  "Interesse romântico",
  "Amante",
  "Mentor",
  "Protegido",
  "Rival",
  "Inimigo",
  "Conhecido",
  "Relação familiar",
  "Relação profissional",
  "Relação indefinida",
  "Relação personalizada",
] as const;
export const levels = [
  "Inimizade",
  "Hostilidade",
  "Aversão",
  "Desconfiança",
  "Ressalva",
  "Neutralidade",
  "Receptividade",
  "Simpatia",
  "Confiança",
  "Confiança profunda",
  "Confiança excepcional",
];
export function trustLabel(n: number) {
  if (!Number.isInteger(n) || n < -5 || n > 5) throw new RangeError("Pontuação inválida");
  return (n > 0 ? "+" : "") + n + " · " + levels[n + 5];
}
export type NpcLink = Person & { score: number; path: string | null };
export type Peer = Person & { kind: string | null; custom: string | null; note: string | null };
export type Bonds = { npcs: NpcLink[]; players: Peer[] };
export type TrustData = {
  npcs: (Person & { score: number | null; status: string })[];
  history: {
    id: string;
    npc_name: string;
    previous: number | null;
    score: number | null;
    changed_at: string;
    changed_by: string;
    reason: string;
  }[];
};

export type Entry = {
  id: string;
  title: string;
  category: string;
  body: string;
  pinned: boolean;
  revision: number;
  created_at: string;
  updated_at: string;
};

export type Thread = Person & {
  demo?: boolean;
  unread: number;
  player: string | null;
  path: string | null;
  mode: "IC" | "OOC";
  identity: string | null;
  preview: string;
  sent_at: string;
  archived: boolean;
};
export type Letter = { seq: number; body: string; mine: boolean; sent_at: string };
export type Directory = { npcs: (Person & { path: string | null })[]; players: Person[] };
export type Operators = { staff: Person[]; assigned: { npc_id: string; user_id: string }[] };
