"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { staffArchiveCharacterAction } from "@/lib/council-actions";

/**
 * Arquivamento por staff (docs/UX_FLOW.md §"* -> archived": dono ou
 * staff com justificativa registrada em audit_events) — a metade "staff"
 * dessa regra não tinha UI até agora. Sempre exige justificativa, nunca
 * silencioso (fica em audit_events via RPC staff_archive_character).
 */
export function StaffArchivePanel({ characterId, status }: { characterId: string; status: string }) {
  const router = useRouter();
  const [justification, setJustification] = useState("");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  if (status === "archived") return null;

  function handleArchive() {
    startTransition(async () => {
      const result = await staffArchiveCharacterAction(characterId, justification);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <VelvetCard>
      <h2 className="font-display text-lg text-foreground">Moderação</h2>
      <p className="mt-1 text-xs text-ink-muted">
        Arquivar como staff é definitivo (ADR 0006) e sempre exige justificativa, registrada em audit_events.
      </p>

      {error ? <p className="mt-2 text-sm text-accent-crimson-bright">{error}</p> : null}

      <Dialog>
        <DialogTrigger asChild>
          <Button type="button" variant="destructive" className="mt-3" disabled={isPending}>
            Arquivar como staff
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Arquivar este personagem como staff?</DialogTitle>
            <DialogDescription>
              É definitivo — não existe caminho de volta (ADR 0006). A justificativa abaixo fica registrada no
              histórico de auditoria da crônica.
            </DialogDescription>
          </DialogHeader>
          <label className="block">
            <span className="font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">
              Justificativa (obrigatória)
            </span>
            <textarea
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              rows={3}
              className="mt-1 w-full resize-none rounded-sm border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </label>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancelar
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              disabled={isPending || justification.trim().length === 0}
              onClick={handleArchive}
            >
              Arquivar definitivamente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </VelvetCard>
  );
}
