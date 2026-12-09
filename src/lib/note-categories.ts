import { Handshake, Swords, Eye, FileText, ThumbsUp, MessageSquareWarning } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NoteCategoryDef {
  label: string;
  icon: LucideIcon;
  className: string;
}

/** Notas de ficha — eventos de RP (pactos, investigações, conflitos). */
export const CHARACTER_NOTE_CATEGORIES = {
  alliance: {
    label: "Aliado / Pacto",
    icon: Handshake,
    className: "border-ornament-gold/50 text-ornament-gold",
  },
  threat: {
    label: "Ameaça / Conflito",
    icon: Swords,
    className: "border-accent-crimson-bright/50 text-accent-crimson-bright",
  },
  investigation: {
    label: "Investigação / Segredo",
    icon: Eye,
    className: "border-border text-ink-muted",
  },
  general: {
    label: "Observação geral",
    icon: FileText,
    className: "border-border text-ink-muted",
  },
} satisfies Record<string, NoteCategoryDef>;

export type CharacterNoteCategory = keyof typeof CHARACTER_NOTE_CATEGORIES;

/** Notas de jogador — comportamento e moderação. */
export const PLAYER_NOTE_CATEGORIES = {
  praise: {
    label: "Elogio",
    icon: ThumbsUp,
    className: "border-ornament-gold/50 text-ornament-gold",
  },
  warning: {
    label: "Advertência",
    icon: MessageSquareWarning,
    className: "border-accent-crimson-bright/50 text-accent-crimson-bright",
  },
  observation: {
    label: "Observação",
    icon: FileText,
    className: "border-border text-ink-muted",
  },
} satisfies Record<string, NoteCategoryDef>;

export type PlayerNoteCategory = keyof typeof PLAYER_NOTE_CATEGORIES;
