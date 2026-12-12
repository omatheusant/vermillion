"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { fieldInputClassName } from "@/components/vermillion/form-field";
import { setPostLikesAction } from "@/lib/darkgram-actions";
import { MAX_EXTRA_COUNT } from "@/lib/darkgram-types";
import { cn } from "@/lib/utils";

/** Curtidas exibidas num post de NPC (só staff). Curtidas reais somam por cima. */
export function PostLikesControl({ postId, likeCount, realLikes }: { postId: string; likeCount: number; realLikes: number }) {
  const router = useRouter();
  const id = useId();
  const [value, setValue] = useState(String(likeCount));
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string }>();
  const [isPending, startTransition] = useTransition();

  return (
    <form
      noValidate
      className="rounded-sm border border-border/70 bg-card/85 p-4 backdrop-blur-sm"
      onSubmit={(e) => {
        e.preventDefault();
        setFeedback(undefined);
        startTransition(async () => {
          const result = await setPostLikesAction(postId, Number(value || 0));
          setFeedback(result.error ? { ok: false, text: result.error } : { ok: true, text: "Salvo." });
          if (!result.error) router.refresh();
        });
      }}
    >
      <label htmlFor={id} className="font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">
        Curtidas exibidas · só narradores
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_EXTRA_COUNT}
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 7))}
          className={cn(fieldInputClassName, "tabular")}
        />
        <Button type="submit" size="sm" disabled={isPending || value === String(likeCount)}>
          {isPending ? "Salvando…" : "Salvar"}
        </Button>
      </div>
      <p className="mt-2 text-xs text-ink-muted">
        {feedback ? (
          <span role="status" className={feedback.ok ? "text-ornament-gold" : "text-accent-crimson-bright"}>
            {feedback.text}{" "}
          </span>
        ) : null}
        {realLikes === 1 ? "1 curtida é real" : `${realLikes} curtidas são reais`}. O mínimo é esse.
      </p>
    </form>
  );
}
