export interface SiteNavItem {
  label: string;
  href: string;
}

/** Navegação de visitante — mesma em todas as páginas públicas. */
export const PUBLIC_NAV: SiteNavItem[] = [
  { label: "O Códice", href: "/codice" },
  { label: "Os Condenados", href: "/personagens" },
  { label: "Lista de espera", href: "/lista-de-espera" },
];

/** Navegação de quem tem sessão — mesma em todas as páginas logadas. */
export const APP_NAV: SiteNavItem[] = [
  { label: "Início", href: "/app" },
  { label: "Meu Grimório", href: "/app/personagens" },
  { label: "O Acervo", href: "/app/acervo" },
  { label: "O Códice", href: "/codice" },
  { label: "Os Condenados", href: "/personagens" },
];

export const DISCORD_INVITE_URL = "https://discord.gg/yFAhVJZHt3";
