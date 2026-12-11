import Link from "next/link";
import { Landmark } from "lucide-react";
import { SignOutButton } from "@/components/vermillion/auth/sign-out-button";
import { isCouncilStaff } from "@/lib/council";

/**
 * Ações do topo nas páginas logadas: "Sair" para todos e, para quem é
 * narrador ou admin, o atalho para o Conselho.
 */
export async function AccountActions() {
  const showCouncil = await isCouncilStaff();

  return (
    <>
      {showCouncil ? (
        <Link
          href="/app/conselho"
          className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-ornament-gold/50 bg-surface-wine/60 px-4 font-badge text-[0.7rem] uppercase tracking-[0.14em] text-ornament-gold transition-colors hover:border-ornament-gold hover:text-ink-ivory"
        >
          <Landmark className="size-3.5" aria-hidden="true" />
          Conselho
        </Link>
      ) : null}
      <SignOutButton />
    </>
  );
}
