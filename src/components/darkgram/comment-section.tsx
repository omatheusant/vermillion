"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Flag, Trash2 } from "lucide-react";
import { ReportDialog } from "@/components/darkgram/report-dialog";
import { DarkgramAvatar } from "@/components/darkgram/darkgram-avatar";
import { RichCaption } from "@/components/darkgram/rich-caption";
import { MentionField } from "@/components/darkgram/mention-field";
import { addCommentAction, deleteCommentAction } from "@/lib/darkgram-actions";
import { MAX_COMMENT, relativeTime, type DarkgramComment, type DarkgramProfile } from "@/lib/darkgram-types";

export function CommentSection({
  postId,
  comments,
  active,
}: {
  postId: string;
  comments: DarkgramComment[];
  active: DarkgramProfile | null;
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const [reportId, setReportId] = useState<string | null>(null);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await addCommentAction(postId, body);
      if (result.error) return setError(result.error);
      setBody("");
      setError(undefined);
      router.refresh();
    });
  }

  return (
    <section aria-labelledby="comentarios" className="rounded-sm border border-border/70 bg-background/75 backdrop-blur-md">
      <h2 id="comentarios" className="border-b border-border/60 px-4 py-3 font-display text-xl text-foreground">
        Comentários <span className="text-sm text-ink-muted tabular">{comments.length}</span>
      </h2>

      {comments.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-ink-muted">Ninguém comentou ainda.</p>
      ) : (
        <ul className="divide-y divide-border/40">
          {comments.map((c) => (
            <li key={c.id} className="group flex gap-3 px-4 py-3">
              <Link href={`/app/darkgram/u/${c.author.handle}`} className="shrink-0">
                <DarkgramAvatar profile={c.author} size="xs" />
              </Link>
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-relaxed break-words whitespace-pre-line text-ink-ivory/85">
                  <Link href={`/app/darkgram/u/${c.author.handle}`} className="mr-1.5 font-medium text-foreground">
                    {c.author.handle}
                  </Link>
                  <RichCaption text={c.body} />
                </p>
                <time dateTime={c.createdAt} className="text-xs text-ink-muted">
                  {relativeTime(c.createdAt)}
                </time>
              </div>
              {c.author.id !== active?.id ? (
                <button
                  type="button"
                  aria-label="Denunciar comentário"
                  onClick={() => setReportId(c.id)}
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-sm text-ink-muted opacity-100 transition-opacity hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                >
                  <Flag className="size-3.5" />
                </button>
              ) : null}
              {c.canDelete ? (
                <button
                  type="button"
                  aria-label="Apagar comentário"
                  disabled={isPending}
                  onClick={() =>
                    startTransition(async () => {
                      const result = await deleteCommentAction(c.id, postId);
                      if (result.error) setError(result.error);
                      router.refresh();
                    })
                  }
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-sm text-ink-muted opacity-100 transition-opacity hover:text-accent-crimson-bright sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {active && !active.memorial ? (
        <form id="comentar" onSubmit={submit} className="flex items-center gap-3 border-t border-border/60 px-4 py-3">
          <DarkgramAvatar profile={active} size="xs" />
          <label className="min-w-0 flex-1">
            <span className="sr-only">Comentar como @{active.handle}</span>
            <MentionField
              value={body}
              onChange={(v) => setBody(v.slice(0, MAX_COMMENT))}
              placeholder={`Comentar como @${active.handle}…`}
              className="w-full bg-transparent py-1.5 text-sm text-foreground outline-none placeholder:text-ink-muted/70"
            />
          </label>
          <button
            type="submit"
            disabled={isPending || body.trim() === ""}
            className="text-sm font-medium text-ornament-gold transition-opacity disabled:opacity-40"
          >
            Publicar
          </button>
        </form>
      ) : (
        <p className="border-t border-border/60 px-4 py-3 text-xs text-ink-muted">
          Crie o perfil do seu personagem para comentar.
        </p>
      )}
      {reportId ? (
        <ReportDialog open onOpenChange={(o) => !o && setReportId(null)} targetKind="comment" targetId={reportId} />
      ) : null}
      {error ? (
        <p role="alert" className="px-4 pb-3 text-xs text-accent-crimson-bright">
          {error}
        </p>
      ) : null}
    </section>
  );
}
