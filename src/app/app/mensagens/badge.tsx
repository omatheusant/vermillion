"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Snapshot } from "./types";
export function CommunicationBadge({ initial, pcs }: { initial: number; pcs: string[] }) {
  const [count, set] = useState(initial);
  useEffect(() => {
    let active = true;
    const db = createClient();
    async function refresh() {
      if (document.hidden) return;
      const counts = await Promise.all(
        pcs.map(async (pc) => {
          const [old, next] = await Promise.all([
            db.rpc("vm_mail", { op: "unread", p: { pc } }),
            db.rpc("vm_communications", { op: "counts", p: { actor: "p:" + pc } }),
          ]);
          const n = next.data as Snapshot | null;
          return Number(old.data || 0) + (n ? n.email + n.sms + n.invites + n.alerts : 0);
        }),
      );
      if (active) set(counts.reduce((a, b) => a + b, 0));
    }
    void refresh();
    const timer = setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [pcs]);
  return count ? (
    <span aria-live="polite" className="rounded-full bg-primary px-2 text-sm" aria-label={count + " não lidas"}>
      {count}
    </span>
  ) : null;
}
