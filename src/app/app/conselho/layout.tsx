import type { ReactNode } from "react";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { SignOutButton } from "@/components/vermillion/auth/sign-out-button";
import { ConselhoSidebar } from "@/components/vermillion/conselho-sidebar";
import { requireCouncilStaff, getReviewQueue } from "@/lib/council";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/app" },
  { label: "Meu Grimório", href: "/app/personagens" },
];

/**
 * Casco único do Conselho: valida staff uma vez (requireCouncilStaff) e
 * monta o rail de navegação persistente — nenhuma sub-rota refaz essa
 * checagem nem duplica o layout de sidebar.
 */
export default async function ConselhoLayout({ children }: { children: ReactNode }) {
  const { supabase, chronicle } = await requireCouncilStaff();
  const queue = await getReviewQueue(supabase, chronicle.id);

  return (
    <GothicShell navItems={NAV_ITEMS} actions={<SignOutButton />}>
      <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-6 py-10 md:flex-row md:gap-10">
        <ConselhoSidebar pendingCount={queue.length} />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </GothicShell>
  );
}
