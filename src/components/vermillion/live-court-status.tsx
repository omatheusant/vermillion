"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CourtStatus } from "./court-status";

export function LiveCourtStatus({ pc, initial }: { pc: string; initial: number | null }) {
  const [score, setScore] = useState(initial);
  useEffect(() => {
    const client = createClient();
    const controller = new AbortController();
    let busy = false;
    async function refresh() {
      if (document.hidden || busy) return;
      busy = true;
      try {
        const { data } = await client.rpc("vm_court_status", { op: "read", p: { pc } })
          .abortSignal(controller.signal);
        if (!controller.signal.aborted && typeof data === "number") setScore(data);
      } finally {
        busy = false;
      }
    }
    const timer = window.setInterval(refresh, 15_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [pc]);
  return <div aria-live="polite" aria-atomic="true"><CourtStatus score={score} /></div>;
}
