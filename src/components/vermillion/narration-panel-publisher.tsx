"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { publishNarrationPanelAction } from "@/lib/narration-actions";

/** Publica (ou atualiza) o embed com o botão "Solicitar narração" no canal escolhido. */
export function NarrationPanelPublisher({ configured, published }: { configured: boolean; published: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ tone: "ok" | "error"; text: string }>();

  function handlePublish() {
    setFeedback(undefined);
    startTransition(async () => {
      const result = await publishNarrationPanelAction();
      if (!result.error) router.refresh();
      setFeedback(
        result.error
          ? { tone: "error", text: result.error }
          : { tone: "ok", text: "Painel publicado no canal escolhido. Se ele já existia, foi atualizado." },
      );
    });
  }

  return (
    <div className="flex flex-col items-start gap-1.5">
      <Button type="button" variant="outline" size="sm" disabled={!configured || isPending} onClick={handlePublish}>
        <Send className="size-3.5" /> {isPending ? "Publicando..." : published ? "Atualizar painel no Discord" : "Publicar painel no Discord"}
      </Button>
      {feedback ? (
        <p
          role="status"
          className={feedback.tone === "error" ? "text-xs text-accent-crimson-bright" : "text-xs text-ink-muted"}
        >
          {feedback.text}
        </p>
      ) : null}
    </div>
  );
}
