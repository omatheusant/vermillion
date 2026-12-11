"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Check, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";
import { saveDiscordBotSettingsAction } from "@/lib/narration-actions";
import { cn } from "@/lib/utils";

interface GuildOption {
  id: string;
  label: string;
  color?: string | null;
}

interface CurrentSettings {
  categoryId: string | null;
  panelChannelId: string | null;
  narratorRoleIds: string[];
}

const MAX_ROLES = 10;

/**
 * Categoria, canal do painel e cargos marcados. Campos controlados e
 * envio sem <form action>: o React 19 reseta formulários de action
 * depois do envio, o que fazia a escolha "sumir" da tela.
 */
export function NarrationBotSettingsForm({
  categories,
  textChannels,
  roles,
  current,
}: {
  categories: GuildOption[];
  textChannels: GuildOption[];
  roles: GuildOption[];
  current: CurrentSettings;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [categoryId, setCategoryId] = useState(current.categoryId ?? "");
  const [panelChannelId, setPanelChannelId] = useState(current.panelChannelId ?? "");
  const [roleIds, setRoleIds] = useState<string[]>(current.narratorRoleIds);
  const [roleFilter, setRoleFilter] = useState("");
  const [feedback, setFeedback] = useState<{ tone: "ok" | "error"; text: string }>();

  const dirty =
    categoryId !== (current.categoryId ?? "") ||
    panelChannelId !== (current.panelChannelId ?? "") ||
    [...roleIds].sort().join() !== [...current.narratorRoleIds].sort().join();

  const visibleRoles = useMemo(() => {
    const term = roleFilter.trim().toLowerCase();
    return term ? roles.filter((r) => r.label.toLowerCase().includes(term)) : roles;
  }, [roles, roleFilter]);

  // Cargo salvo que sumiu do servidor continua visível para poder ser desmarcado.
  const missingRoleIds = roleIds.filter((id) => !roles.some((r) => r.id === id));

  function toggleRole(id: string) {
    setFeedback(undefined);
    setRoleIds((prev) => {
      if (prev.includes(id)) return prev.filter((r) => r !== id);
      if (prev.length >= MAX_ROLES) return prev;
      return [...prev, id];
    });
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFeedback(undefined);
    startTransition(async () => {
      const result = await saveDiscordBotSettingsAction({ categoryId, panelChannelId, narratorRoleIds: roleIds });
      if (result.error) {
        setFeedback({ tone: "error", text: result.error });
        return;
      }
      setFeedback({ tone: "ok", text: "Configuração salva." });
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <SelectField
          id="bot-category"
          label="Categoria dos pedidos"
          help="onde os canais narração-usuário são criados"
          placeholder="Escolha uma categoria"
          options={categories}
          value={categoryId}
          onChange={(v) => {
            setCategoryId(v);
            setFeedback(undefined);
          }}
        />
        <SelectField
          id="bot-panel-channel"
          label="Canal do painel"
          help="onde fica o botão de pedido"
          placeholder="Escolha um canal"
          options={textChannels}
          value={panelChannelId}
          onChange={(v) => {
            setPanelChannelId(v);
            setFeedback(undefined);
          }}
        />
      </div>

      <fieldset>
        <legend className="flex w-full flex-wrap items-baseline justify-between gap-2">
          <span className="font-badge text-[0.7rem] uppercase tracking-[0.1em] text-ink-muted">
            Cargos marcados nos pedidos
          </span>
          <span className="text-xs text-ink-muted">
            {roleIds.length} de até {MAX_ROLES} · marcados, veem o canal e podem assumir/fechar
          </span>
        </legend>

        {roles.length > 12 ? (
          <div className="relative mt-3">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Filtrar cargos"
              placeholder="Filtrar cargos"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className={cn(fieldInputClassName, "pl-8")}
            />
          </div>
        ) : null}

        <div className="mt-3 flex max-h-72 flex-wrap gap-2 overflow-y-auto pr-1">
          {missingRoleIds.map((id) => (
            <RoleChip
              key={id}
              label="Cargo removido do servidor"
              color={null}
              selected
              onToggle={() => toggleRole(id)}
            />
          ))}
          {visibleRoles.map((role) => (
            <RoleChip
              key={role.id}
              label={role.label}
              color={role.color ?? null}
              selected={roleIds.includes(role.id)}
              disabled={!roleIds.includes(role.id) && roleIds.length >= MAX_ROLES}
              onToggle={() => toggleRole(role.id)}
            />
          ))}
          {visibleRoles.length === 0 ? <p className="text-xs text-ink-muted">Nenhum cargo com esse nome.</p> : null}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={isPending || !dirty}>
          {isPending ? "Salvando..." : "Salvar configuração"}
        </Button>
        {dirty && !isPending ? <span className="text-xs text-ornament-gold">Alterações não salvas</span> : null}
        {feedback ? (
          <span
            role="status"
            className={cn("text-xs", feedback.tone === "error" ? "text-accent-crimson-bright" : "text-ink-muted")}
          >
            {feedback.text}
          </span>
        ) : null}
      </div>
    </form>
  );
}

function RoleChip({
  label,
  color,
  selected,
  disabled,
  onToggle,
}: {
  label: string;
  color: string | null;
  selected: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        selected
          ? "border-ornament-gold/70 bg-surface-wine text-foreground"
          : "border-border text-ink-muted hover:border-ornament-gold/40 hover:text-foreground",
      )}
    >
      <span
        aria-hidden="true"
        className="size-2.5 shrink-0 rounded-full border border-border"
        style={color ? { backgroundColor: color, borderColor: color } : undefined}
      />
      {label}
      {selected ? <Check className="size-3 text-ornament-gold" aria-hidden="true" /> : null}
    </button>
  );
}

function SelectField({
  id,
  label,
  help,
  placeholder,
  options,
  value,
  onChange,
}: {
  id: string;
  label: string;
  help: string;
  placeholder: string;
  options: GuildOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  const missing = value !== "" && !options.some((o) => o.id === value);

  return (
    <FormField label={label} htmlFor={id}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={`${id}-hint`}
        className={fieldInputClassName}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {missing ? <option value={value}>Removido do servidor (escolha outro)</option> : null}
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      <p id={`${id}-hint`} className="text-xs text-ink-muted">
        {help.charAt(0).toUpperCase() + help.slice(1)}.
      </p>
    </FormField>
  );
}
