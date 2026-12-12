"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";
import { saveDarkgramChannelAction } from "@/lib/darkgram-actions";
import type { GuildOption } from "@/lib/discord/settings";

const COPY = {
  posts: {
    label: "Canal dos posts",
    help: "Cada post novo vira um embed com as imagens e o botão “Ver no Darkgram”.",
  },
  stories: {
    label: "Canal dos stories",
    help: "Cada story novo vira um embed com a imagem e a hora em que some. Quando o story vence ou é apagado, a mensagem sai do canal.",
  },
} as const;

/** Canal onde o bot publica cada post ou story novo do Darkgram (vazio = não publica). */
export function DarkgramChannelForm({
  kind,
  textChannels,
  current,
}: {
  kind: "posts" | "stories";
  textChannels: GuildOption[];
  current: string | null;
}) {
  const copy = COPY[kind];
  const inputId = `darkgram-channel-${kind}`;
  const [channelId, setChannelId] = useState(current ?? "");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string }>();
  const [isPending, startTransition] = useTransition();
  const missing = channelId !== "" && !textChannels.some((c) => c.id === channelId);

  return (
    <div className="space-y-4">
      <FormField label={copy.label} htmlFor={inputId}>
        <select
          id={inputId}
          value={channelId}
          onChange={(e) => {
            setChannelId(e.target.value);
            setFeedback(undefined);
          }}
          className={fieldInputClassName}
        >
          <option value="">Não publicar no Discord</option>
          {missing ? <option value={channelId}>Removido do servidor (escolha outro)</option> : null}
          {textChannels.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <p className="text-xs text-ink-muted">
          {copy.help} O bot precisa poder enviar mensagens, incorporar links e anexar arquivos nesse canal.
        </p>
      </FormField>
      <div className="flex items-center gap-3">
        <Button
          type="button"
          size="sm"
          disabled={isPending || channelId === (current ?? "")}
          onClick={() =>
            startTransition(async () => {
              const result = await saveDarkgramChannelAction(kind, channelId);
              setFeedback(result.error ? { ok: false, text: result.error } : { ok: true, text: "Canal salvo." });
            })
          }
        >
          {isPending ? "Salvando…" : "Salvar canal"}
        </Button>
        {feedback ? (
          <p role="status" className={feedback.ok ? "text-sm text-ornament-gold" : "text-sm text-accent-crimson-bright"}>
            {feedback.text}
          </p>
        ) : null}
      </div>
    </div>
  );
}
