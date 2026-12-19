import { advantageEntry, extraEffects } from "@/domain/v5/advantages-guide";
import { GuideLink } from "./guide-reference";

export function AdvantageReference({ name, summary }: {
  name: string;
  summary?: string | null;
}) {
  const entry = advantageEntry(name);
  const description = entry?.description ?? extraEffects.get(name) ?? summary;
  if (!description) return null;
  return (
    <>
      <p className="mt-1 text-sm leading-relaxed text-ink-muted">{description}</p>
      {entry && <GuideLink volume="vantagens-e-defeitos" page={entry.page} title={"Consultar " + entry.name} />}
    </>
  );
}
