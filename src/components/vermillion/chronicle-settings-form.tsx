"use client";

import { useState } from "react";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import { Button } from "@/components/ui/button";
import { updateChronicleSettingsAction } from "@/lib/council-actions";

const SECTS = [
  { value: "camarilla", label: "Camarilla" },
  { value: "sabbat", label: "Sabá" },
  { value: "independent", label: "Independente" },
];

interface Settings {
  tenets: string;
  sabbat_players: boolean;
  ancilla_creation: boolean;
  allow_life_boon: boolean;
  clans_enabled: string[] | null;
  sects_enabled: string[];
  starting_budget: { merits: number; flaws: number; humanity: number };
}

export function ChronicleSettingsForm({
  chronicleId,
  initialSettings,
  clans,
}: {
  chronicleId: string;
  initialSettings: Record<string, unknown>;
  clans: { id: string; name: string }[];
}) {
  const [settings, setSettings] = useState<Settings>({
    tenets: typeof initialSettings.tenets === "string" ? initialSettings.tenets : "",
    ancilla_creation: initialSettings.ancilla_creation === true,
    allow_life_boon: initialSettings.allow_life_boon === true,
    sabbat_players: initialSettings.sabbat_players === true,
    clans_enabled: (initialSettings.clans_enabled as string[] | null) ?? null,
    sects_enabled: (initialSettings.sects_enabled as string[]) ?? [],
    starting_budget: (initialSettings.starting_budget as Settings["starting_budget"]) ?? {
      merits: 7,
      flaws: 2,
      humanity: 7,
    },
  });
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string>();

  const allClansEnabled = settings.clans_enabled === null;

  function toggleSect(value: string) {
    setSettings((prev) => ({
      ...prev,
      sects_enabled: prev.sects_enabled.includes(value)
        ? prev.sects_enabled.filter((s) => s !== value)
        : [...prev.sects_enabled, value],
    }));
  }

  function toggleClan(id: string) {
    setSettings((prev) => {
      const current = prev.clans_enabled ?? clans.map((c) => c.id);
      const next = current.includes(id) ? current.filter((c) => c !== id) : [...current, id];
      return { ...prev, clans_enabled: next.length === clans.length ? null : next };
    });
  }

  async function handleSave() {
    setStatus("saving");
    const result = await updateChronicleSettingsAction(chronicleId, { ...initialSettings, ...settings });
    if (result.error) {
      setStatus("error");
      setError(result.error);
      return;
    }
    setStatus("saved");
  }

  return (
    <VelvetCard className="mt-4 space-y-5">
      <label className="block">
        Princípios da crônica
        <textarea rows={4} maxLength={4000} className="mt-2 block w-full rounded-sm border border-border bg-background p-3"
          value={settings.tenets} onChange={e => setSettings({ ...settings, tenets: e.target.value })} />
        <span className="text-sm text-ink-muted">Estes princípios aparecem em todas as fichas da crônica.</span>
      </label>
      <div>
        <h3 className="font-badge text-xs uppercase tracking-[0.1em] text-ink-muted">Seitas habilitadas</h3>
        <div className="mt-2 flex flex-wrap gap-3">
          {SECTS.map((s) => (
            <label key={s.value} className="flex items-center gap-1.5 text-sm text-foreground">
              <input
                type="checkbox"
                checked={settings.sects_enabled.includes(s.value)}
                onChange={() => toggleSect(s.value)}
              />
              {s.label}
            </label>
          ))}
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={settings.sabbat_players} disabled={!settings.sects_enabled.includes("sabbat")}
            onChange={event => setSettings({ ...settings, sabbat_players:event.target.checked })} />
          Autorizar Sabá para jogadores desta crônica
        </label>
      </div>

      <div>
        <h3 className="font-badge text-xs uppercase tracking-[0.1em] text-ink-muted">Clãs habilitados</h3>
        <p className="text-xs text-ink-muted">{allClansEnabled ? "Todos habilitados (padrão)." : ""}</p>
        <div className="mt-2 flex flex-wrap gap-3">
          {clans.map((clan) => (
            <label key={clan.id} className="flex items-center gap-1.5 text-sm text-foreground">
              <input
                type="checkbox"
                checked={allClansEnabled || (settings.clans_enabled?.includes(clan.id) ?? false)}
                onChange={() => toggleClan(clan.id)}
              />
              {clan.name}
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-badge text-xs uppercase tracking-[0.1em] text-ink-muted">Orçamento inicial</h3>
        <label className="mt-3 block text-sm">
          <input type="checkbox" checked={settings.ancilla_creation} onChange={event => {
            const active = event.target.checked;
            const adjustment = active ? 2 : -2;
            setSettings({ ...settings, ancilla_creation: active, starting_budget: {
              ...settings.starting_budget,
              merits: Math.max(0, settings.starting_budget.merits + adjustment),
              flaws: Math.max(0, settings.starting_budget.flaws + adjustment),
            } });
          }} /> Criação ancilla ou mais antiga · acrescenta 2 a cada orçamento e libera Arcaico e Vivendo no Passado
        </label>
        <label className="mt-2 block text-sm">
          <input type="checkbox" checked={settings.allow_life_boon}
            onChange={event => setSettings({ ...settings, allow_life_boon: event.target.checked })} /> Autorizar Favor de vida na criação desta crônica
        </label>
        <div className="mt-2 grid grid-cols-3 gap-3">
          <label className="text-xs text-ink-muted">
            Vantagens
            <input
              type="number"
              value={settings.starting_budget.merits}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  starting_budget: { ...prev.starting_budget, merits: Number(e.target.value) },
                }))
              }
              className="mt-1 w-full rounded-sm border border-border bg-background px-2 py-1.5 text-sm text-foreground"
            />
          </label>
          <label className="text-xs text-ink-muted">
            Defeitos
            <input
              type="number"
              value={settings.starting_budget.flaws}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  starting_budget: { ...prev.starting_budget, flaws: Number(e.target.value) },
                }))
              }
              className="mt-1 w-full rounded-sm border border-border bg-background px-2 py-1.5 text-sm text-foreground"
            />
          </label>
          <label className="text-xs text-ink-muted">
            Humanidade
            <input
              type="number"
              value={settings.starting_budget.humanity}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  starting_budget: { ...prev.starting_budget, humanity: Number(e.target.value) },
                }))
              }
              className="mt-1 w-full rounded-sm border border-border bg-background px-2 py-1.5 text-sm text-foreground"
            />
          </label>
        </div>
      </div>

      {error ? <p className="text-sm text-accent-crimson-bright">{error}</p> : null}

      <Button type="button" onClick={handleSave} disabled={status === "saving"}>
        {status === "saving" ? "Salvando..." : status === "saved" ? "Salvo" : "Salvar configuração"}
      </Button>
    </VelvetCard>
  );
}
