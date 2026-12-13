import Link from "next/link";
import type { Person } from "@/lib/night";
import { GothicShell } from "./gothic-shell";
import { APP_NAV } from "@/lib/site-nav";
import { AccountActions } from "./auth/account-actions";
import type { ReactNode } from "react";
export function NightPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <GothicShell navItems={APP_NAV} actions={<AccountActions />} homeHref="/app">
      <div className="folio">
        <h1>{title}</h1>
        <div data-divider aria-hidden />
        {children}
      </div>
    </GothicShell>
  );
}
export function Unavailable() {
  return (
    <p role="status" className="muted">
      Este conteúdo está indisponível no momento. Tente novamente mais tarde.
    </p>
  );
}

export function CharacterPicker({ characters, current }: { characters: Person[]; current?: Person }) {
  if (!current)
    return (
      <Link className="night-button" href="/app/personagens/novo">
        Começar meu Abraço
      </Link>
    );
  return (
    <nav className="tools mb-5" aria-label="Personagem">
      {characters.map((c) => (
        <Link
          key={c.id}
          href={"?pc=" + c.id}
          aria-current={c.id === current.id ? "page" : undefined}
          className="link-gilded"
        >
          {c.name}
        </Link>
      ))}
    </nav>
  );
}
