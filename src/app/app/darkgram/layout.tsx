import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { APP_NAV } from "@/lib/site-nav";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { AccountActions } from "@/components/vermillion/auth/account-actions";
import { DarkgramNav } from "@/components/darkgram/darkgram-nav";
import { IdentitySwitcher } from "@/components/darkgram/identity-switcher";
import { getDarkgramContext } from "@/lib/darkgram";

export const metadata = { title: { default: "Darkgram", template: "%s · Darkgram" } };

/**
 * Casco do Darkgram. Só membros da crônica (getDarkgramContext devolve
 * null para quem não é membro). O perfil ativo vem de um cookie,
 * validado contra os perfis que o usuário realmente opera.
 */
export default async function DarkgramLayout({ children }: { children: ReactNode }) {
  const ctx = await getDarkgramContext();
  if (!ctx) notFound();
  const canPost = !!ctx.active && !ctx.active.memorial;

  return (
    <GothicShell navItems={APP_NAV} homeHref="/app" actions={<AccountActions />}>
      <div className="mx-auto max-w-5xl px-4 pt-8 pb-28 sm:px-6 md:pb-20">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border/60 pb-4">
          <Link href="/app/darkgram" className="font-display text-3xl tracking-tight text-foreground italic md:text-4xl">
            Darkgram
          </Link>
          <div className="flex items-center gap-3">
            <div className="hidden md:block">
              <DarkgramNav profileHref={ctx.active ? `/app/darkgram/u/${ctx.active.handle}` : null} canPost={canPost} />
            </div>
            {ctx.active ? <IdentitySwitcher actable={ctx.actable} active={ctx.active} /> : null}
          </div>
        </header>
        <div className="md:hidden">
          <DarkgramNav profileHref={ctx.active ? `/app/darkgram/u/${ctx.active.handle}` : null} canPost={canPost} />
        </div>
        <div className="pt-8">{children}</div>
      </div>
    </GothicShell>
  );
}
