"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Home, ImagePlus, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

/** Abas do Darkgram. No celular viram uma barra fixa embaixo, como num app. */
export function DarkgramNav({ profileHref, canPost }: { profileHref: string | null; canPost: boolean }) {
  const pathname = usePathname();
  const items = [
    { href: "/app/darkgram", label: "Feed", icon: Home, active: pathname === "/app/darkgram" },
    { href: "/app/darkgram/explorar", label: "Explorar", icon: Compass, active: pathname.startsWith("/app/darkgram/explorar") },
    ...(canPost
      ? [{ href: "/app/darkgram/novo", label: "Foto ou vídeo", icon: ImagePlus, active: pathname.startsWith("/app/darkgram/novo") }]
      : []),
    {
      href: profileHref ?? "/app/darkgram/perfil",
      label: "Perfil",
      icon: UserRound,
      active: profileHref ? pathname === profileHref : pathname.startsWith("/app/darkgram/perfil"),
    },
  ];

  return (
    <nav
      data-darkgram-nav
      aria-label="Darkgram"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-background/92 backdrop-blur-md md:static md:border-0 md:bg-transparent md:backdrop-blur-none"
    >
      <ul className="mx-auto flex max-w-md justify-around md:max-w-none md:justify-start md:gap-1">
        {items.map(({ href, label, icon: Icon, active }) => (
          <li key={label}>
            <Link
              href={href}
              aria-label={Icon === ImagePlus ? "Publicar foto ou vídeo" : undefined}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 px-4 py-2.5 text-[0.65rem] transition-colors md:flex-row md:gap-2 md:rounded-sm md:px-3 md:py-2 md:text-sm",
                Icon === ImagePlus && !active && "rounded-md border border-red-700 bg-red-950/70 text-white",
                active ? "text-foreground md:bg-surface-wine/70" : "text-ink-muted hover:text-foreground",
              )}
            >
              <Icon className={cn("size-5 md:size-4", active && "text-ornament-gold")} aria-hidden="true" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
