"use client";
import Link from "next/link";
import { Mail, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Snapshot } from "./types";
export function CommunicationLink({ initial, pcs }: { initial: number; pcs: string[] }) {
  const [{ count, href }, set] = useState({ count: initial, href: "/app/mensagens" });
  useEffect(() => {
    let active = true;
    const db = createClient();
    let latest = 0;
    async function refresh() {
      if (document.hidden) return;
      const request = ++latest;
      const counts = await Promise.all(
        pcs.map(async (pc) => {
          const [old, next] = await Promise.all([
            db.rpc("vm_mail", { op: "unread", p: { pc } }),
            db.rpc("vm_communications", { op: "counts", p: { actor: "p:" + pc } }),
          ]);
          const n = next.data as Snapshot | null;
          return {
            pc,
            sms: n?.sms ?? 0,
            total: Number(old.data || 0) + (n ? n.email + n.sms + n.invites + n.alerts : 0),
          };
        }),
      );
      if (!active || request !== latest) return;
      const target = counts.find((c) => c.sms > 0) ?? counts.find((c) => c.total > 0);
      set({
        count: counts.reduce((sum, c) => sum + c.total, 0),
        href: target ? "/app/mensagens?pc=" + target.pc + (target.sms ? "&channel=sms" : "") : "/app/mensagens",
      });
    }
    const channel = db.channel("home-communications");
    for (const pc of pcs) {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table: "vm_comm_updates", filter: "person=eq.p:" + pc },
        refresh,
      );
    }
    if (pcs.length) channel.subscribe();
    void refresh();
    const timer = setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      void db.removeChannel(channel);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [pcs]);
  return (
    <Link href={href} style={{ gap: "0.65em" }}>
      <Mail aria-hidden />
      Comunicações
      <span role="status" className="empty:hidden">
        {count > 0 && (
          <span className="inline-block rounded-full bg-[#ab001e] px-2 py-0.5 text-xs text-white shadow-[0_0_12px_#a8002255]">
            {count} {count === 1 ? "nova" : "novas"}
          </span>
        )}
      </span>
      <ChevronRight aria-hidden />
    </Link>
  );
}
