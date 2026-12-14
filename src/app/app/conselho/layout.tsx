import "./conselho.css";
import { AltarAtmosphere } from "@/components/vermillion/altar-atmosphere";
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
      <div className="council-chamber">
        <AltarAtmosphere />
        <div className="council-vault" aria-hidden="true">
          {[0, 1, 2].map((id) => (
            <svg key={id} viewBox="0 0 100 40">
              <path d="M49 18 46 11 45 16Q25 -3 1 4Q18 9 15 19Q28 13 30 27Q40 21 50 39Q60 21 70 27Q72 13 85 19Q82 9 99 4Q75 -3 55 16L54 11 51 18Z" />
            </svg>
          ))}
        </div>
        <ConselhoSidebar admin={role === "admin"} pendingCount={queue.length} />
        <div className="council-content min-w-0 flex-1">{children}</div>
      </div>
    </GothicShell>
  );
}
