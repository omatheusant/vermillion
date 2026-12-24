"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { VelvetCard } from "./velvet-card";
import { setSheetEditing } from "@/lib/council-actions";

export function SheetEditControl({ id, version, open }: { id: string; version: number; open: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const router = useRouter();
  return (
    <VelvetCard>
      <h2 className="font-display text-lg">Edição {open ? "liberada" : "bloqueada"}</h2>
      <form className="mt-3 space-y-3 text-sm" onSubmit={e => {
        e.preventDefault();
        const reason = String(new FormData(e.currentTarget).get("reason") ?? "");
        start(async () => {
          const result = await setSheetEditing(id, version, !open, reason);
          setError(result.error ?? "");
          router.refresh();
        });
      }}>
        {open ? <p>Bloquear preserva as alterações salvas e impede novas edições.</p> :
          <label className="block">Ajustes autorizados
            <textarea name="reason" required maxLength={500} rows={3}
              placeholder="Ex. Corrigir apenas nome real e nascimento"
              className="mt-2 block w-full rounded-sm border border-border bg-background p-2" />
            <span className="text-xs text-ink-muted">Libera a ficha inteira. A descrição fica no histórico administrativo para conferência.</span>
          </label>}
        <Button disabled={pending} type="submit">{pending ? "Salvando…" : open ? "Bloquear edição" : "Liberar edição"}</Button>
        {error && <p role="alert">{error}</p>}
      </form>
      <a className="mt-3 block text-sm underline" href="#alteracoes">Ver histórico de alterações</a>
    </VelvetCard>
  );
}
