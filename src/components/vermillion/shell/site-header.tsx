"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { VermillionWordmark } from "@/components/vermillion/vermillion-wordmark";
import type { SiteNavItem } from "@/lib/site-nav";

function isActive(pathname: string, href: string) {
  if (href === "/" || href === "/app") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Topo fixo: wordmark, navegação com indicador de página atual e, no
 * mobile, um painel lateral (Sheet) — antes a navegação simplesmente
 * sumia abaixo de `md`. Ganha fundo opaco só depois de rolar, para o
 * hero da landing respirar sob ele.
 */
export function SiteHeader({
  navItems,
  actions,
  homeHref = "/",
}: {
  navItems: SiteNavItem[];
  actions?: ReactNode;
  homeHref?: string;
}) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "site-mast fixed inset-x-0 top-0 z-50 border-b [view-transition-name:site-header] transition-[background-color,border-color,backdrop-filter] duration-300",
        scrolled
          ? "border-border/70 bg-background/85 backdrop-blur-md"
          : "border-transparent bg-gradient-to-b from-background/80 to-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <Link
          href={homeHref}
          className="shrink-0 transition-opacity hover:opacity-80"
          aria-label="Vermillion — início"
        >
          <span className="flex items-center gap-2 text-sm tracking-[0.14em] xl:text-base">
            <Image
              src="/dashboard/vermillion-logo.png"
              width={84}
              height={84}
              alt=""
              className="size-14 xl:size-[68px]"
            />
            <span className="border-l border-white pl-4">VERMILLION</span>
          </span>
        </Link>

        {navItems.length > 0 ? (
          <nav
            aria-label="Navegação principal"
            className="hidden items-center gap-7 text-sm text-ink-muted lg:flex"
          >
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
                className="link-gilded py-1"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 sm:flex">{actions}</div>
          {navItems.length > 0 || actions ? (
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger
                className="inline-flex size-9 items-center justify-center rounded-sm border border-border text-ink-muted transition-colors hover:border-ornament-gold/60 hover:text-foreground lg:hidden"
                aria-label="Abrir menu"
              >
                <Menu className="size-4" aria-hidden="true" />
              </SheetTrigger>
              <SheetContent
                data-dashboard-menu="true"
                side="right"
                className="w-[86%] max-w-sm border-border px-6 pt-16 pb-8"
              >
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <VermillionWordmark size="sm" className="text-ornament-gold" />
                <div className="gold-rule my-2" />
                <nav aria-label="Navegação principal (mobile)" className="flex flex-col">
                  {navItems.map((item) => {
                    const active = isActive(pathname, item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center justify-between border-b border-border/40 py-4 font-display text-2xl transition-colors",
                          active ? "text-foreground" : "text-ink-muted hover:text-foreground",
                        )}
                      >
                        {item.label}
                        {active ? (
                          <span aria-hidden="true" className="size-1.5 rotate-45 bg-ornament-gold" />
                        ) : null}
                      </Link>
                    );
                  })}
                </nav>
                {actions ? (
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-8">{actions}</div>
                ) : null}
              </SheetContent>
            </Sheet>
          ) : null}
        </div>
      </div>
      <div data-divider aria-hidden="true" />
    </header>
  );
}
