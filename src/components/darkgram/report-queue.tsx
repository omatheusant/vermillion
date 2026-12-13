"use client";
import { videoPath } from "@/lib/darkgram-media";
import { DarkVideo } from "./video";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { DarkgramAvatar } from "@/components/darkgram/darkgram-avatar";
import { resolveReportAction } from "@/lib/darkgram-actions";
import { REPORT_REASONS, relativeTime } from "@/lib/darkgram-types";
import type { DarkgramReportRow } from "@/lib/darkgram";
import { fieldInputClassName } from "@/components/vermillion/form-field";
import { cn } from "@/lib/utils";

export function ReportQueue({ reports, closed }: { reports: DarkgramReportRow[]; closed: boolean }) {
  if (reports.length === 0) {
    return (
      <p className="rounded-sm border border-dashed border-border/70 px-6 py-14 text-center text-sm text-ink-muted">
        {closed ? "Nenhuma denúncia fechada ainda." : "Nenhuma denúncia aberta. A noite está tranquila."}
      </p>
    );
  }
  return (
    <ul className="space-y-4">
      {reports.map((r) => (
        <ReportItem key={r.id} report={r} />
      ))}
    </ul>
  );
}

function ReportItem({ report }: { report: DarkgramReportRow }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const open = report.status === "open";
  const removable = report.target && report.targetKind !== "profile";

  function act(action: "remove" | "dismiss") {
    startTransition(async () => {
      const result = await resolveReportAction(report.id, action, note);
      if (result.error) return setError(result.error);
      router.refresh();
    });
  }

  return (
    <li className="rounded-sm border border-border/70 bg-card/85 p-4 backdrop-blur-sm md:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
        <span className="rounded-full border border-accent-crimson-bright/50 px-2 py-0.5 font-badge text-[0.6rem] uppercase tracking-[0.1em] text-accent-crimson-bright">
          {REPORT_REASONS[report.reason]}
        </span>
        <span>
          {report.target?.label ?? "Conteúdo"} denunciado por <span className="text-foreground">@{report.reporterUsername}</span>
        </span>
        <span className="ml-auto">{relativeTime(report.createdAt)}</span>
      </div>

      {report.details ? <p className="mt-3 text-sm text-ink-ivory/85">“{report.details}”</p> : null}

      {report.target ? (
        <div className="mt-4 flex gap-4 rounded-sm border border-border/60 bg-background/60 p-3">
          {report.target.thumb ? (
            videoPath(report.target.thumb) ? (
              <div className="w-48 max-w-full">
                <DarkVideo src={report.target.thumb} />
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={report.target.thumb} alt="" className="size-20 shrink-0 rounded-[2px] object-cover" />
            )
          ) : null}
          <div className="min-w-0 flex-1 text-sm">
            {report.target.author ? (
              <p className="flex items-center gap-2">
                <DarkgramAvatar profile={report.target.author} size="xs" />
                <span className="text-foreground">@{report.target.author.handle}</span>
              </p>
            ) : null}
            {report.target.text ? (
              <p className="mt-2 line-clamp-4 whitespace-pre-line text-ink-ivory/80">{report.target.text}</p>
            ) : null}
            {report.target.href ? (
              <Link
                href={report.target.href}
                target="_blank"
                className="link-gilded mt-2 inline-block text-xs text-ornament-gold"
              >
                Abrir no Darkgram
              </Link>
            ) : null}
          </div>
        </div>
      ) : (
        <p className="mt-4 text-sm text-ink-muted">O conteúdo já foi removido.</p>
      )}

      {open ? (
        <div className="mt-4 space-y-3">
          <label className="block">
            <span className="sr-only">Nota da decisão</span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, 500))}
              placeholder="Nota da decisão (opcional, só o Conselho vê)"
              className={fieldInputClassName}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {removable ? (
              <Button type="button" size="sm" variant="destructive" disabled={isPending} onClick={() => act("remove")}>
                Remover {report.target!.label.toLowerCase()}
              </Button>
            ) : null}
            <Button type="button" size="sm" variant="outline" disabled={isPending} onClick={() => act("dismiss")}>
              {report.target ? "Arquivar sem ação" : "Fechar denúncia"}
            </Button>
          </div>
          {report.targetKind === "profile" ? (
            <p className="text-xs text-ink-muted">Perfis não são apagados por aqui: edite o perfil ou fale com o jogador.</p>
          ) : null}
          {error ? (
            <p role="alert" className="text-sm text-accent-crimson-bright">
              {error}
            </p>
          ) : null}
        </div>
      ) : (
        <p className={cn("mt-4 text-xs", report.status === "resolved" ? "text-ornament-gold" : "text-ink-muted")}>
          {report.status === "resolved" ? "Conteúdo removido" : "Arquivada sem ação"}
          {report.resolvedAt ? ` ${relativeTime(report.resolvedAt)}` : ""}
          {report.resolution ? ` · ${report.resolution}` : ""}
        </p>
      )}
    </li>
  );
}
