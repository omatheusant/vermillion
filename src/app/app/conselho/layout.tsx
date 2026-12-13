import type { ReactNode } from "react";
import { APP_NAV } from "@/lib/site-nav";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { AccountActions } from "@/components/vermillion/auth/account-actions";
import { ConselhoSidebar } from "@/components/vermillion/conselho-sidebar";
import { requireCouncilStaff, getReviewQueue } from "@/lib/council";

/**
 * Casco único do Conselho: valida staff uma vez (requireCouncilStaff) e
 * monta o rail de navegação persistente — nenhuma sub-rota refaz essa
 * checagem nem duplica o layout de sidebar.
 */
export default async function ConselhoLayout({ children }: { children: ReactNode }) {
  const { supabase, chronicle, role } = await requireCouncilStaff();
  const queue = await getReviewQueue(supabase, chronicle.id);

  return (
    <GothicShell navItems={APP_NAV} homeHref="/app" actions={<AccountActions />}>
      <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-6 py-10 pb-24 md:flex-row md:gap-10">
        <ConselhoSidebar admin={role === "admin"} pendingCount={queue.length} />
        <div className="council-content min-w-0 flex-1">{children}</div>
      </div>
    </GothicShell>
  );
}
