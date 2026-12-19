import { advantageEntry } from "@/domain/v5/advantages-guide";
import { GuideLink } from "./guide-reference";

export function AdvantageReference({ name, summary, compact }: {
  name: string;
  summary?: string | null;
  compact?: boolean;
}) {
  const entry = advantageEntry(name);
  const description = entry?.description ?? summary;
  if (!description) return null;
  const body = (
    <>
      <p className="mt-1 text-sm leading-relaxed text-ink-muted">{description}</p>
      {entry && <GuideLink volume="vantagens-e-defeitos" page={entry.page} title={"Consultar " + entry.name} />}
    </>
  );
  return compact ? (
    <details className="mt-1 text-sm">
      <summary className="cursor-pointer py-1 text-ink-muted hover:text-foreground">Ver efeito</summary>
      {body}
    </details>
  ) : body;
}
