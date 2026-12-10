import { Compass, Dices, Castle } from "lucide-react";
import type { LucideIcon } from "lucide-react";

/**
 * Metadados de categoria do Acervo — módulo client-safe (sem
 * "server-only"/Supabase) porque componentes client (library-admin.tsx,
 * formulário de upload) precisam dos rótulos e ícones para montar os
 * checkboxes. A consulta aos documentos em si fica em src/lib/library.ts.
 */
export interface LibraryCategoryDef {
  label: string;
  description: string;
  icon: LucideIcon;
}

export const LIBRARY_CATEGORIES = {
  primeiros_passos: {
    label: "Primeiros Passos",
    description: "Guias de boas-vindas para quem está começando na crônica.",
    icon: Compass,
  },
  mecanicas: {
    label: "Mecânicas de Jogo",
    description: "Resumos de regras e sistemas usados nas sessões.",
    icon: Dices,
  },
  lore_da_cronica: {
    label: "Lore da Crônica",
    description: "Ambientação específica de Londres e da mesa do Vermillion.",
    icon: Castle,
  },
} satisfies Record<string, LibraryCategoryDef>;

export type LibraryCategorySlug = keyof typeof LIBRARY_CATEGORIES;
