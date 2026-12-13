"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Hourglass,
  ScrollText,
  Users,
  UserPlus,
  Ghost,
  History,
  SlidersHorizontal,
  LibraryBig,
  Castle,
  Drama,
  Bot,
  Flag,
  MapPin,
  Newspaper,
  Mail,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/app/conselho", label: "Visão Geral", icon: LayoutDashboard, exact: true },
  { href: "/app/conselho/comunicacoes", label: "Comunicações", icon: Mail },
  { href: "/app/conselho/sussurros", label: "Sussurros de Londres", icon: Newspaper },
  { href: "/app/conselho/fila", label: "Fila de Avaliação", icon: Hourglass },
  { href: "/app/conselho/personagens", label: "Personagens", icon: ScrollText },
  { href: "/app/conselho/jogadores", label: "Jogadores", icon: Users },
  { href: "/app/conselho/lista-de-espera", label: "Lista de Espera", icon: UserPlus },
  { href: "/app/conselho/clas", label: "Clãs", icon: Castle },
  { href: "/app/conselho/acervo", label: "O Acervo", icon: LibraryBig },
  { href: "/app/conselho/narracoes", label: "Narrações", icon: Drama },
  { href: "/app/conselho/darkgram", label: "Darkgram", icon: Flag },
  { href: "/app/conselho/bots", label: "Bots", icon: Bot },
  { href: "/app/conselho/npcs", label: "NPCs", icon: Ghost },
  { href: "/app/conselho/locais", label: "Locais", icon: MapPin },
  { href: "/app/conselho/atividade", label: "Atividade", icon: History },
  { href: "/app/conselho/configuracao", label: "Configuração", icon: SlidersHorizontal },
] as const;

/**
 * Trilho de navegação do Conselho — rail fixo em desktop, pílulas
 * roláveis em mobile. Indicador ativo é a única animação autoral desta
 * superfície (modo Operate: escaneabilidade antes de expressão).
 */
export function ConselhoSidebar({ pendingCount, admin }: { pendingCount: number; admin: boolean }) {
  const items = NAV_ITEMS.filter((i) => admin || i.href !== "/app/conselho/sussurros");
  const pathname = usePathname();

  function isActive(href: string, exact?: boolean) {
    return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <>
      {/* Mobile: pílulas horizontais roláveis */}
      <nav
        aria-label="Navegação do Conselho"
        className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 md:hidden"
      >
        {items.map((item) => {
          const active = isActive(item.href, "exact" in item ? item.exact : false);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 font-badge text-[0.65rem] uppercase tracking-[0.08em] transition-colors",
                active
                  ? "border-ornament-gold/60 bg-surface-wine text-ornament-gold"
                  : "border-border text-ink-muted hover:border-ornament-gold/40",
              )}
            >
              <item.icon className="size-3.5" aria-hidden="true" />
              {item.label}
              {item.href === "/app/conselho/fila" && pendingCount > 0 ? (
                <span className="rounded-full bg-accent-crimson-deep px-1.5 text-[0.6rem] text-ink-ivory">
                  {pendingCount}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      {/* Desktop: rail fixo */}
      <nav aria-label="Navegação do Conselho" className="hidden w-[232px] shrink-0 md:block">
        <div className="sticky top-24 space-y-0.5">
          {items.map((item) => {
            const active = isActive(item.href, "exact" in item ? item.exact : false);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group relative flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm transition-colors",
                  active ? "text-foreground" : "text-ink-muted hover:text-foreground",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-y-1 left-0 w-0.5 rounded-full bg-ornament-gold transition-all duration-300 ease-out",
                    active ? "opacity-100" : "opacity-0 group-hover:opacity-40",
                  )}
                />
                <span
                  className={cn(
                    "absolute inset-0 rounded-sm transition-colors duration-200",
                    active ? "bg-surface-wine" : "bg-transparent",
                  )}
                  aria-hidden="true"
                />
                <item.icon className="relative size-4 shrink-0" aria-hidden="true" />
                <span className="relative flex-1">{item.label}</span>
                {item.href === "/app/conselho/fila" && pendingCount > 0 ? (
                  <span className="relative rounded-full bg-accent-crimson-deep px-1.5 py-0.5 font-badge text-[0.6rem] tabular-nums text-ink-ivory">
                    {pendingCount}
                  </span>
                ) : null}
                {"soon" in item && item.soon ? (
                  <span className="relative font-badge text-[0.55rem] uppercase tracking-[0.06em] text-ink-muted/60">
                    Em breve
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
