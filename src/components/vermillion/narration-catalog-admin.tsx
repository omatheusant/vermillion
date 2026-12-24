"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";
import { StaffTable, StaffTableHead, StaffTableRow, StaffTableCell, StaffEmptyState } from "@/components/vermillion/staff-table";
import {
  createNarrationCatalogItemAction,
  deleteNarrationCatalogItemAction,
  setNarrationCatalogItemAvailabilityAction,
  updateNarrationCatalogItemAction,
  type NarrationActionState,
} from "@/lib/narration-actions";
import type { NarrationCatalogEntry, NarrationCatalogKind } from "@/lib/narration";

const COPY: Record<NarrationCatalogKind, { noun: string; add: string; empty: string; namePlaceholder: string }> = {
  npc: {
    noun: "NPC",
    add: "Cadastrar NPC",
    empty: "Nenhum NPC cadastrado ainda.",
    namePlaceholder: "Ex.: Delphine Aurelia Montclair (Toreador)",
  },
  scene: {
    noun: "cenário",
    add: "Cadastrar cenário",
    empty: "Nenhum cenário cadastrado ainda.",
    namePlaceholder: "Ex.: Pub The Rusted Crown",
  },
};

const initialState: NarrationActionState = {};

/**
 * Catálogo que alimenta os menus do bot. "Oculto" tira a opção do
 * Discord sem perder o cadastro; remover é definitivo (pedidos antigos
 * guardam o nome do jeito que era).
 */
export function NarrationCatalogAdmin({ kind, items }: { kind: NarrationCatalogKind; items: NarrationCatalogEntry[] }) {
  const [isAdding, setIsAdding] = useState(false);
  const copy = COPY[kind];
  const available = items.filter((i) => i.isAvailable).length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-muted">
          {available} de {items.length} {available === 1 ? "disponível" : "disponíveis"} no menu do Discord.
        </p>
        {kind === "npc" ? (
          <a className="text-sm underline" href="https://vermillion-acervo-teste.sabledesu.workers.dev/npcs">Gerenciar NPCs no Acervo</a>
        ) : !isAdding ? (
          <Button type="button" variant="outline" size="sm" onClick={() => setIsAdding(true)}>
            <Plus className="size-3.5" /> {copy.add}
          </Button>
        ) : null}
      </div>

      {isAdding ? <CatalogCreateForm kind={kind} onDone={() => setIsAdding(false)} /> : null}

      <div className="mt-4">
        {items.length === 0 ? (
          <StaffEmptyState>{copy.empty}</StaffEmptyState>
        ) : (
          <StaffTable>
            <StaffTableHead columns={["Nome", "Descrição no menu", "Status", " "]} />
            <tbody>
              {items.map((item) => (
                <CatalogRow key={item.id} kind={kind} item={item} />
              ))}
            </tbody>
          </StaffTable>
        )}
      </div>
    </div>
  );
}

function CatalogCreateForm({ kind, onDone }: { kind: NarrationCatalogKind; onDone: () => void }) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(createNarrationCatalogItemAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const copy = COPY[kind];

  useEffect(() => {
    if (!state.success) return;
    formRef.current?.reset();
    onDone();
    router.refresh();
    // Só reage à mudança de state.success (mesmo padrão de library-admin.tsx).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.success]);

  return (
    <VelvetCard className="mt-4">
      <form ref={formRef} action={formAction} className="space-y-4">
        <input type="hidden" name="kind" value={kind} />
        <FormField label="Nome" htmlFor={`${kind}-name`}>
          <input
            id={`${kind}-name`}
            name="name"
            required
            maxLength={100}
            placeholder={copy.namePlaceholder}
            className={fieldInputClassName}
          />
        </FormField>
        <FormField
          label="Descrição curta (opcional)"
          htmlFor={`${kind}-description`}
          help={<span className="normal-case text-ink-muted/70">— aparece embaixo do nome no menu</span>}
        >
          <input id={`${kind}-description`} name="description" maxLength={100} className={fieldInputClassName} />
        </FormField>

        {state.error ? <p className="text-sm text-accent-crimson-bright">{state.error}</p> : null}

        <div className="flex gap-2">
          <Button type="submit" size="sm" disabled={isPending}>
            {isPending ? "Salvando..." : "Salvar"}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onDone} disabled={isPending}>
            Cancelar
          </Button>
        </div>
      </form>
    </VelvetCard>
  );
}

function CatalogRow({ kind, item }: { kind: NarrationCatalogKind; item: NarrationCatalogEntry }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [description, setDescription] = useState(item.description ?? "");
  const [error, setError] = useState<string>();

  function run(action: () => Promise<NarrationActionState>, onSuccess?: () => void) {
    setError(undefined);
    startTransition(async () => {
      const result = await action();
      if (result.error) {
        setError(result.error);
        return;
      }
      onSuccess?.();
      router.refresh();
    });
  }

  function handleDelete() {
    if (!window.confirm(`Remover "${item.name}"? Para só tirar do menu, use "Ocultar".`)) return;
    run(() => deleteNarrationCatalogItemAction(kind, item.id));
  }

  if (isEditing) {
    return (
      <StaffTableRow>
        <StaffTableCell>
          <input
            aria-label="Nome"
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
            className={fieldInputClassName}
          />
        </StaffTableCell>
        <StaffTableCell>
          <input
            aria-label="Descrição"
            value={description}
            maxLength={100}
            onChange={(e) => setDescription(e.target.value)}
            className={fieldInputClassName}
          />
          {error ? <p className="mt-1 text-xs text-accent-crimson-bright">{error}</p> : null}
        </StaffTableCell>
        <StaffTableCell colSpan={2}>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              size="sm"
              disabled={isPending}
              onClick={() =>
                run(() => updateNarrationCatalogItemAction(kind, item.id, { name, description }), () => setIsEditing(false))
              }
            >
              Salvar
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => {
                setName(item.name);
                setDescription(item.description ?? "");
                setError(undefined);
                setIsEditing(false);
              }}
            >
              Cancelar
            </Button>
          </div>
        </StaffTableCell>
      </StaffTableRow>
    );
  }

  return (
    <StaffTableRow className={item.isAvailable ? undefined : "opacity-60"}>
      <StaffTableCell>{item.name}</StaffTableCell>
      <StaffTableCell className="text-ink-muted">
        {item.description ?? "—"}
        {error ? <p className="mt-1 text-xs text-accent-crimson-bright">{error}</p> : null}
      </StaffTableCell>
      <StaffTableCell>
        <span className="inline-flex items-center gap-1.5 font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">
          {item.isAvailable ? (
            <>
              <Eye className="size-3.5 text-ornament-gold" aria-hidden="true" /> No menu
            </>
          ) : (
            <>
              <EyeOff className="size-3.5" aria-hidden="true" /> Oculto
            </>
          )}
        </span>
      </StaffTableCell>
      <StaffTableCell>
        {kind === "scene" && <div className="flex justify-end gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => run(() => setNarrationCatalogItemAvailabilityAction(kind, item.id, !item.isAvailable))}
          >
            {item.isAvailable ? "Ocultar" : "Mostrar"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={isPending}
            onClick={() => setIsEditing(true)}
            aria-label={`Editar ${item.name}`}
          >
            <Pencil className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="icon-sm"
            disabled={isPending}
            onClick={handleDelete}
            aria-label={`Remover ${item.name}`}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>}
      </StaffTableCell>
    </StaffTableRow>
  );
}
