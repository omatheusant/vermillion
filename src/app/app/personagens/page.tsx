import { redirect } from "next/navigation";
import { APP_NAV } from "@/lib/site-nav";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { PageHeader } from "@/components/vermillion/page-header";
import { CharacterRoster } from "@/components/vermillion/character-roster";
import { AccountActions } from "@/components/vermillion/auth/account-actions";
import { listMyCharacters } from "@/lib/characters";

/**
 * Com o teto atual de 1 personagem ativo usável (ADR 0002, 2026-11-22),
 * a aba principal do jogador é a própria Ficha Viva — não uma grade de
 * cards. O Grimório só aparece de fato quando não há personagem (estado
 * vazio). O 2º slot existe no banco (ADR 0002), mas fica oculto da UI.
 */
export default async function MeuGrimorioPage() {
  const characters = await listMyCharacters();

  if (characters.length === 1) {
    redirect(`/app/personagens/${characters[0].id}`);
  }

  return (
    <GothicShell navItems={APP_NAV} homeHref="/app" actions={<AccountActions />}>
      <div className="mx-auto max-w-6xl px-4 pt-16 pb-24 sm:px-6 md:pt-24">
        <PageHeader
          eyebrow="Meu Grimório"
          title="Um nome, sempre à mão."
          description="Rascunho, ficha em avaliação ou personagem aprovado — tudo o que você ainda não arquivou."
        />
        <CharacterRoster characters={characters} />
      </div>
    </GothicShell>
  );
}
