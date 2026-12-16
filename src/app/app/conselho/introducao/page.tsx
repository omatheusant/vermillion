import { admin } from "@/lib/night-server";
import { TrailerForm } from "./trailer-form";

export default async function IntroSettings() {
  const { supabase } = await admin();
  const { data, error } = await supabase.rpc("vm_intro", { op: "config", p: {} });
  const url = data && typeof data === "object" && "trailer" in data ? data.trailer : null;
  return (
    <section className="council-tool panel silver-frame stack">
      <h1>Introdução</h1>
      <p>O trailer aparece no primeiro acesso de contas novas. Quem já assistiu ou pulou não o verá novamente.</p>
      <TrailerForm initial={typeof url === "string" ? url : ""} available={!error} />
    </section>
  );
}
