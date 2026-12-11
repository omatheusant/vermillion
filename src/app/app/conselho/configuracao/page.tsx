import { ChronicleSettingsForm } from "@/components/vermillion/chronicle-settings-form";
import { requireCouncilStaff } from "@/lib/council";
import { getClanCatalog } from "@/lib/wizard";

export default async function ConselhoConfiguracaoPage() {
  const { supabase, chronicle } = await requireCouncilStaff();
  const clans = await getClanCatalog(supabase);

  return (
    <div>
      <h1 className="font-display text-4xl font-medium text-foreground md:text-5xl">Configuração da Crônica</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Clãs e seitas habilitados, e orçamento inicial de pontos. O limite de personagens por jogador é fixo e não é
        ajustável por aqui.
      </p>
      <div className="mt-6">
        <ChronicleSettingsForm
          chronicleId={chronicle.id}
          initialSettings={chronicle.settings as Record<string, unknown>}
          clans={clans.map((c) => ({ id: c.id, name: c.name }))}
        />
      </div>
    </div>
  );
}
