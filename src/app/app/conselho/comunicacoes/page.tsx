import { Central, type Params } from "../../mensagens/central";
import { requireCouncilStaff } from "@/lib/council";
export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const { role } = await requireCouncilStaff();
  return (
    <section className="stack council-tool">
      <h2>Comunicações narrativas</h2>
      <Central params={await searchParams} admin={role === "admin"} />
    </section>
  );
}
