import { RouteFade } from "./page-transition";
import Link from "next/link";
import type { ReactNode } from "react";
import { VermillionWordmark } from "@/components/vermillion/vermillion-wordmark";
import { SiteHeader } from "@/components/vermillion/shell/site-header";
import { PageBackdrop } from "@/components/vermillion/page-backdrop";
import { PublicActions } from "@/components/vermillion/shell/public-actions";
import { AccountActions } from "@/components/vermillion/auth/account-actions";
import { APP_NAV, DISCORD_INVITE_URL, PUBLIC_NAV, type SiteNavItem } from "@/lib/site-nav";
import { createClient } from "@/lib/supabase/server";

export type GothicShellNavItem = SiteNavItem;

/**
 * Casco de página comum ao site: topo fixo com navegação (desktop e
 * mobile) e rodapé legal obrigatório (Dark Pack) — todas as rotas usam
 * este shell, nunca um layout corporativo genérico
 * (docs/DESIGN_SYSTEM.md).
 *
 * Sem `navItems`, a navegação segue a sessão: quem está logado vê o
 * mesmo topo da área logada (Início, Grimório, Acervo, Códice e conta)
 * também nas páginas públicas, e o visitante vê o menu público com
 * "Entrar". `bare` esconde as ações (telas de autenticação, onde
 * "Entrar" seria redundante).
 */
export async function GothicShell({
  children,
  navItems,
  actions,
  dashboard = false,
  bare = false,
  homeHref,
}: {
  children: ReactNode;
  navItems?: SiteNavItem[];
  actions?: ReactNode;
  dashboard?: boolean;
  bare?: boolean;
  homeHref?: string;
}) {
  let resolvedNav = navItems ?? PUBLIC_NAV;
  let resolvedActions: ReactNode = bare ? null : (actions ?? <PublicActions />);
  let resolvedHome = homeHref;

  if (!navItems && !bare) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      resolvedNav = APP_NAV;
      resolvedActions = actions ?? <AccountActions />;
      resolvedHome = homeHref ?? "/app";
    }
  }

  return (
    <div className="page-vignette relative isolate flex min-h-screen flex-col">
      {!dashboard && <PageBackdrop />}
      <a
        href="#conteudo"
        className="sr-only z-[60] rounded-sm bg-surface-wine px-4 py-2 text-sm text-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Pular para o conteúdo
      </a>
      <SiteHeader navItems={resolvedNav} actions={resolvedActions} homeHref={resolvedHome} />

      <main id="conteudo" className="relative flex-1 pt-[var(--header-height)]">
        <RouteFade />
        {children}
      </main>

      <footer className="relative border-t border-border/60 bg-surface-ebony/40">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-4">
            <VermillionWordmark size="md" />
            <p className="max-w-xs font-display text-lg leading-snug text-ink-muted">
              Toda eternidade começa com um nome.
            </p>
          </div>
          <nav aria-label="A crônica" className="space-y-3 text-sm">
            <p className="marginalia">A crônica</p>
            <ul className="space-y-2 text-ink-muted">
              <li><Link href="/codice" className="link-gilded">O Códice</Link></li>
              <li><Link href="/codice/condenados" className="link-gilded">Os Condenados</Link></li>
              <li><Link href="/codice/londres" className="link-gilded">Londres 2027</Link></li>
              <li><Link href="/lista-de-espera" className="link-gilded">Lista de espera</Link></li>
            </ul>
          </nav>
          <nav aria-label="Comunidade" className="space-y-3 text-sm">
            <p className="marginalia">Mesa</p>
            <ul className="space-y-2 text-ink-muted">
              <li>
                <a href={DISCORD_INVITE_URL} target="_blank" rel="noreferrer" className="link-gilded">
                  Servidor no Discord
                </a>
              </li>
              <li><Link href="/entrar" className="link-gilded">Entrar</Link></li>
              <li><Link href="/cadastro" className="link-gilded">Criar conta</Link></li>
            </ul>
          </nav>
        </div>
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="gold-rule" />
          <p className="py-6 text-xs leading-relaxed text-ink-muted/80">
            Vermillion é um projeto de fã, gratuito e não afiliado nem endossado pela Paradox Interactive.{" "}
            <strong className="font-medium text-ink-muted">Vampire: The Masquerade®</strong> é marca registrada da
            Paradox Interactive AB. Produzido sob o acordo Dark Pack.
          </p>
        </div>
      </footer>
    </div>
  );
}
