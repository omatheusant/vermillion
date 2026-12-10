import { redirect } from "next/navigation";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { CharacterRoster } from "@/components/vermillion/character-roster";
import { SignOutButton } from "@/components/vermillion/auth/sign-out-button";
import { listMyCharacters } from "@/lib/characters";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/app" },
  { label: "O Acervo", href: "/app/acervo" },
  { label: "O Códice", href: "/codice" },
  { label: "Os Condenados", href: "/personagens" },
];

/**
 * Com o teto atual de 1 personagem ativo usável (ADR 0002, 2026-11-22),
 * a aba principal do jogador é a própria Ficha Viva — não uma grade de
 * cards. O Grimório só aparece de fato quando não há personagem (estado
 * vazio) ou, no futuro, se o 2º slot for destravado e houver mais de um
 * ativo.
 */
export default async function MeuGrimorioPage() {
  const characters = await listMyCharacters();

  if (characters.length === 1) {
    redirect(`/app/personagens/${characters[0].id}`);
  }

  return (
    <GothicShell navItems={NAV_ITEMS} actions={<SignOutButton />}>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <header className="mb-8 flex flex-col gap-2">
          <p className="font-badge text-xs uppercase tracking-[0.2em] text-ink-muted">
            Meu Grimório
          </p>
          <h1 className="font-display text-3xl text-foreground md:text-4xl">
            Um nome, sempre à mão.
          </h1>
          <p className="max-w-xl text-sm text-ink-muted">
            Rascunho, ficha em avaliação ou personagem aprovado — tudo o que
            você ainda não arquivou. Um segundo slot já existe, mas ainda
            está bloqueado.
          </p>
        </header>
        <CharacterRoster characters={characters} />
      </div>
    </GothicShell>
  );
}
