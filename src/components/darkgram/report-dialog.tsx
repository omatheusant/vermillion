"use client";

import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fieldInputClassName } from "@/components/vermillion/form-field";
import { reportAction } from "@/lib/darkgram-actions";
import { REPORT_REASONS, type ReportReason, type ReportTarget } from "@/lib/darkgram-types";
import { cn } from "@/lib/utils";

const TARGET_LABEL: Record<ReportTarget, string> = {
  post: "este post",
  comment: "este comentário",
  story: "este story",
  profile: "este perfil",
};

/** Denúncia anônima para quem foi denunciado; só a staff vê quem denunciou. */
export function ReportDialog({
  open,
  onOpenChange,
  targetKind,
  targetId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetKind: ReportTarget;
  targetId: string;
}) {
  const id = useId();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const [isPending, startTransition] = useTransition();

  function reset(next: boolean) {
    onOpenChange(next);
    if (!next) {
      setReason(null);
      setDetails("");
      setError(undefined);
      setSent(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={reset}>
      {/* z acima do visualizador de stories (z-60), que fica sobre o topo do site (z-50). */}
      <DialogContent className="z-[80]">
        {sent ? (
          <>
            <DialogHeader>
              <DialogTitle>Denúncia enviada</DialogTitle>
              <DialogDescription>O Conselho vai analisar. Quem foi denunciado não fica sabendo quem denunciou.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button type="button" size="sm" onClick={() => reset(false)}>
                Fechar
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Denunciar {TARGET_LABEL[targetKind]}</DialogTitle>
              <DialogDescription>Só o Conselho vê denúncias. Escolha o motivo.</DialogDescription>
            </DialogHeader>
            <div role="radiogroup" aria-label="Motivo" className="space-y-1.5">
              {(Object.keys(REPORT_REASONS) as ReportReason[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={reason === key}
                  onClick={() => setReason(key)}
                  className={cn(
                    "w-full rounded-sm border px-3 py-2 text-left text-sm transition-colors",
                    reason === key ? "border-ornament-gold/60 bg-ornament-gold/10 text-foreground" : "border-border text-ink-muted hover:text-foreground",
                  )}
                >
                  {REPORT_REASONS[key]}
                </button>
              ))}
            </div>
            <label htmlFor={`${id}-details`} className="sr-only">
              Detalhes
            </label>
            <textarea
              id={`${id}-details`}
              value={details}
              onChange={(e) => setDetails(e.target.value.slice(0, 1000))}
              rows={3}
              placeholder={reason === "other" ? "O que aconteceu? (obrigatório)" : "Detalhes (opcional)"}
              className={cn(fieldInputClassName, "resize-y")}
            />
            {error ? (
              <p role="alert" className="text-sm text-accent-crimson-bright">
                {error}
              </p>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="ghost" size="sm" onClick={() => reset(false)}>
                Cancelar
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!reason || isPending}
                onClick={() =>
                  startTransition(async () => {
                    const result = await reportAction({ targetKind, targetId, reason: reason!, details });
                    if (result.error) return setError(result.error);
                    setSent(true);
                  })
                }
              >
                {isPending ? "Enviando…" : "Enviar denúncia"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
