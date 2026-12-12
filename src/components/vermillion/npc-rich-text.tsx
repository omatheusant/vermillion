import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Texto das fichas de NPC no formato do Discord: **negrito**, *itálico*,
 * listas com "-" e citações com ">". Vira elementos React, nunca HTML
 * cru, então nada digitado no Conselho é interpretado como marcação.
 */
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) out.push(text.slice(last, index));
    const token = match[0];
    if (token.startsWith("**") || token.startsWith("__")) {
      out.push(
        <strong key={key++} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>,
      );
    } else {
      out.push(<em key={key++}>{token.slice(1, -1)}</em>);
    }
    last = index + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

type Block = { kind: "p" | "ul" | "quote"; lines: string[] };

function blocks(body: string): Block[] {
  const result: Block[] = [];
  for (const chunk of body.replace(/\r/g, "").split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    let current: Block | null = null;
    for (const line of lines) {
      const kind: Block["kind"] = /^[-•]\s+/.test(line) ? "ul" : line.startsWith(">") ? "quote" : "p";
      const clean = line.replace(/^[-•]\s+/, "").replace(/^>\s?/, "");
      if (!current || current.kind !== kind) {
        current = { kind, lines: [] };
        result.push(current);
      }
      current.lines.push(clean);
    }
  }
  return result;
}

export function NpcRichText({ body, className }: { body: string; className?: string }) {
  return (
    <div className={cn("space-y-4 text-pretty text-[0.95rem] leading-relaxed text-ink-ivory/80", className)}>
      {blocks(body).map((block, i) => {
        if (block.kind === "ul") {
          return (
            <ul key={i} className="space-y-1.5 pl-1">
              {block.lines.map((line, j) => (
                <li key={j} className="flex gap-3">
                  <span aria-hidden="true" className="mt-[0.6em] size-1 shrink-0 rotate-45 bg-ornament-gold/70" />
                  <span>{inline(line)}</span>
                </li>
              ))}
            </ul>
          );
        }
        if (block.kind === "quote") {
          return (
            <blockquote key={i} className="border-l-2 border-ornament-gold/40 pl-4 font-display text-lg text-ink-ivory italic">
              {block.lines.map((line, j) => (
                <Fragment key={j}>
                  {j > 0 ? <br /> : null}
                  {inline(line)}
                </Fragment>
              ))}
            </blockquote>
          );
        }
        return (
          <p key={i}>
            {block.lines.map((line, j) => (
              <Fragment key={j}>
                {j > 0 ? <br /> : null}
                {inline(line)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
