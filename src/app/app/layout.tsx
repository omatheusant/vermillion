import { createClient } from "@/lib/supabase/server";
import { Premiere } from "./premiere";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("vm_intro", { op: "pending", p: {} })
    .abortSignal(AbortSignal.timeout(3500));
  if (!data || typeof data !== "object" || Array.isArray(data) ||
      typeof data.account !== "string" || typeof data.seconds !== "number") return children;

  return (
    <>
      <Premiere key={data.account} src={typeof data.trailer === "string" ? data.trailer : ""} account={data.account} seconds={data.seconds} />
      {children}
    </>
  );
}
