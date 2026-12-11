"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";
import { saveDiscordBotSettingsAction, type NarrationActionState } from "@/lib/narration-actions";

interface GuildOption {
  id: string;
  label: string;
}

const initialState: NarrationActionState = {};

/** Escolha de categoria, canal do painel e cargo dos narradores (listas vindas do servidor conectado). */
export function NarrationBotSettingsForm({
  categories,
  textChannels,
  roles,
  current,
}: {
  categories: GuildOption[];
  textChannels: GuildOption[];
  roles: GuildOption[];
  current: { categoryId: string | null; panelChannelId: string | null; narratorRoleId: string | null };
}) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(saveDiscordBotSettingsAction, initialState);

  useEffect(() => {
    if (state.success) router.refresh();
    // Só reage à mudança de state.success (mesmo padrão de library-admin.tsx).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      <SelectField
        id="bot-category"
        name="categoryId"
        label="Categoria dos pedidos"
        help="onde os canais narração-usuário são criados"
        placeholder="Escolha uma categoria"
        options={categories}
        defaultValue={current.categoryId}
      />
      <SelectField
        id="bot-panel-channel"
        name="panelChannelId"
        label="Canal do painel"
        help="onde fica o botão Solicitar narração"
        placeholder="Escolha um canal"
        options={textChannels}
        defaultValue={current.panelChannelId}
      />
      <SelectField
        id="bot-narrator-role"
        name="narratorRoleId"
        label="Cargo dos narradores"
        help="é marcado nos pedidos e pode assumir/fechar"
        placeholder="Escolha um cargo"
        options={roles}
        defaultValue={current.narratorRoleId}
      />

      {state.error ? <p className="text-sm text-accent-crimson-bright">{state.error}</p> : null}
      {state.success ? (
        <p role="status" className="text-sm text-ink-muted">
          Configuração salva.
        </p>
      ) : null}

      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? "Salvando..." : "Salvar configuração"}
      </Button>
    </form>
  );
}

function SelectField({
  id,
  name,
  label,
  help,
  placeholder,
  options,
  defaultValue,
}: {
  id: string;
  name: string;
  label: string;
  help: string;
  placeholder: string;
  options: GuildOption[];
  defaultValue: string | null;
}) {
  const known = defaultValue && options.some((o) => o.id === defaultValue) ? defaultValue : "";

  return (
    <FormField label={label} htmlFor={id} help={<span className="normal-case text-ink-muted/70">— {help}</span>}>
      <select id={id} name={name} required defaultValue={known} className={fieldInputClassName}>
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </FormField>
  );
}
