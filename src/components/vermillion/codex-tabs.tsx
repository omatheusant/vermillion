"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Castle, Ghost, Landmark, MapPin, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export const CODEX_TABS = [
  { href: "/codice", label: "Clãs", icon: Castle },
  { href: "/codice/condenados", label: "Os Condenados", icon: Users },
  { href: "/codice/npcs", label: "NPCs", icon: Ghost },
  { href: "/codice/locais", label: "Locais", icon: MapPin },
  { href: "/codice/londres", label: "Londres 2027", icon: Landmark },
] as const;

/**
 * Abas do Códice. Cada aba é uma rota própria (link compartilhável,
 * renderizada no servidor), com o mesmo visual de linha das abas da ficha.
 */
export function CodexTabs() {
  const pathname = usePathname();
  const activeRef = useRef<HTMLAnchorElement>(null);

  // No celular a linha de abas rola: a aba atual nunca fica escondida.
  useEffect(() => {
    // Na abertura por âncora, respeita a posição do clã solicitado.
    if (pathname === "/codice" && window.location.hash) return;
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [pathname]);

  return (
    <nav aria-label="Seções do Códice" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max min-w-full gap-1 border-b border-border/60">
        {CODEX_TABS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                ref={active ? activeRef : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors",
                  "after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-ornament-gold after:transition-opacity",
                  active ? "text-foreground after:opacity-100" : "text-ink-muted after:opacity-0 hover:text-foreground"
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
