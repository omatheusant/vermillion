"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { RotateCcw, Save, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";
import { DiscordEmbedPreview } from "@/components/vermillion/discord-embed-preview";
import { savePanelEmbedAction } from "@/lib/narration-actions";
import { DEFAULT_PANEL_EMBED, PANEL_EMBED_LIMITS, type PanelEmbedContent } from "@/lib/discord/narration-ui";
import { cn } from "@/lib/utils";

/**
 * Editor do embed do painel (#solicitar-narração) com prévia ao vivo.
 * "Salvar" guarda o texto; "Salvar e enviar" também publica/atualiza a
 * mensagem no Discord.
 */
export function NarrationEmbedEditor({
  initial,
  canPublish,
  published,
  channelLabel,
}: {
  initial: PanelEmbedContent;
  canPublish: boolean;
  published: boolean;
  channelLabel: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [content, setContent] = useState<PanelEmbedContent>(initial);
  const [saved, setSaved] = useState<PanelEmbedContent>(initial);
  const [feedback, setFeedback] = useState<{ tone: "ok" | "error"; text: string }>();

  const dirty = (Object.keys(content) as (keyof PanelEmbedContent)[]).some((key) => content[key] !== saved[key]);

  function update<K extends keyof PanelEmbedContent>(key: K, value: PanelEmbedContent[K]) {
    setFeedback(undefined);
    setContent((prev) => ({ ...prev, [key]: value }));
  }

  function submit(publish: boolean) {
    setFeedback(undefined);
    startTransition(async () => {
      const result = await savePanelEmbedAction(content, { publish });
      if (result.error) {
        setFeedback({ tone: "error", text: result.error });
        return;
      }
      setSaved(content);
      setFeedback({
        tone: "ok",
        text: publish
          ? published
            ? "Embed salvo e atualizado no Discord."
            : "Embed salvo e enviado ao Discord."
          : "Embed salvo. Ainda não foi enviado ao Discord.",
      });
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <VelvetCard>
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl text-foreground">Mensagem do painel</h2>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isPending}
              onClick={() => {
                setContent(DEFAULT_PANEL_EMBED);
                setFeedback(undefined);
              }}
            >
              <RotateCcw className="size-3.5" /> Texto padrão
            </Button>
          </div>

          <FormField
            label="Título"
            htmlFor="embed-title"
            help={<Counter value={content.title} max={PANEL_EMBED_LIMITS.title} />}
          >
            <input
              id="embed-title"
              value={content.title}
              maxLength={PANEL_EMBED_LIMITS.title}
              onChange={(e) => update("title", e.target.value)}
              className={fieldInputClassName}
            />
          </FormField>

          <FormField
            label="Descrição"
            htmlFor="embed-description"
            help={<Counter value={content.description} max={PANEL_EMBED_LIMITS.description} />}
          >
            <textarea
              id="embed-description"
              rows={10}
              value={content.description}
              maxLength={PANEL_EMBED_LIMITS.description}
              onChange={(e) => update("description", e.target.value)}
              className={cn(fieldInputClassName, "resize-y font-mono text-xs leading-relaxed")}
            />
          </FormField>
          <p className="-mt-2 text-xs leading-relaxed text-ink-muted">
            Aceita a formatação do Discord: <code>**negrito**</code>, <code>*itálico*</code>,{" "}
            <code>__sublinhado__</code>, <code>&gt; citação</code>, <code># título</code>, <code>- lista</code>, emojis.
          </p>

          <div className="grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)]">
            <FormField label="Cor" htmlFor="embed-color">
              <div className="flex items-center gap-2">
                <input
                  id="embed-color"
                  type="color"
                  value={content.color}
                  onChange={(e) => update("color", e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded-sm border border-border bg-background p-1"
                />
                <span className="font-mono text-xs text-ink-muted">{content.color}</span>
              </div>
            </FormField>
            <FormField
              label="Texto do botão"
              htmlFor="embed-button"
              help={<Counter value={content.buttonLabel} max={PANEL_EMBED_LIMITS.buttonLabel} />}
            >
              <input
                id="embed-button"
                value={content.buttonLabel}
                maxLength={PANEL_EMBED_LIMITS.buttonLabel}
                onChange={(e) => update("buttonLabel", e.target.value)}
                className={fieldInputClassName}
              />
            </FormField>
          </div>

          <FormField
            label="Rodapé (opcional)"
            htmlFor="embed-footer"
            help={<Counter value={content.footer} max={PANEL_EMBED_LIMITS.footer} />}
          >
            <input
              id="embed-footer"
              value={content.footer}
              maxLength={PANEL_EMBED_LIMITS.footer}
              onChange={(e) => update("footer", e.target.value)}
              className={fieldInputClassName}
            />
          </FormField>
        </div>
      </VelvetCard>

      <div className="space-y-4">
        <div>
          <p className="mb-2 font-badge text-[0.7rem] uppercase tracking-[0.1em] text-ink-muted">
            Prévia {channelLabel ? <span className="normal-case tracking-normal">· em {channelLabel}</span> : null}
          </p>
          <DiscordEmbedPreview {...content} />
        </div>

        <VelvetCard>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending || !dirty}
                onClick={() => submit(false)}
              >
                <Save className="size-3.5" /> Salvar
              </Button>
              <Button type="button" size="sm" disabled={isPending || !canPublish} onClick={() => submit(true)}>
                <Send className="size-3.5" />{" "}
                {isPending ? "Enviando..." : published ? "Salvar e atualizar no Discord" : "Salvar e enviar ao Discord"}
              </Button>
            </div>
            {!canPublish ? (
              <p className="text-xs text-ink-muted">
                Para enviar, termine a aba Configuração (servidor, categoria, canal e cargos).
              </p>
            ) : (
              <p className="text-xs text-ink-muted">
                {published
                  ? "O painel já está no canal — enviar de novo atualiza a mesma mensagem, sem duplicar."
                  : "O painel ainda não foi enviado ao canal."}
              </p>
            )}
            {dirty && !isPending ? <p className="text-xs text-ornament-gold">Alterações não salvas.</p> : null}
            {feedback ? (
              <p
                role="status"
                className={cn("text-sm", feedback.tone === "error" ? "text-accent-crimson-bright" : "text-foreground")}
              >
                {feedback.text}
              </p>
            ) : null}
          </div>
        </VelvetCard>
      </div>
    </div>
  );
}

function Counter({ value, max }: { value: string; max: number }) {
  return (
    <span
      className={cn(
        "ml-auto normal-case tabular-nums",
        value.length > max * 0.9 ? "text-ornament-gold" : "text-ink-muted/70",
      )}
    >
      {value.length}/{max}
    </span>
  );
}
