import type { Metadata } from "next";
import { LoreDivider } from "@/components/vermillion/lore-divider";
import { AFFILIATION_LABELS, getCodexClans, type CodexClan } from "@/lib/codex";
import { DISCIPLINE_LABELS } from "@/lib/v5-labels";
import { FeatureImage } from "@/components/vermillion/feature-image";
import { clanImageUrl } from "@/lib/clan-images";

export const metadata: Metadata = {
  title: "O Códice",
  description: "A wiki de Vermillion. Os clãs da noite londrina de Vermillion, nas palavras dos narradores da crônica.",
};

function ClanDossier({ clan }: { clan: CodexClan }) {
  const paragraphs = (clan.flavorText ?? "").split(/\n\s*\n/).filter(Boolean);
  const source = [clan.sourceDocument, clan.sourcePage ? `p. ${clan.sourcePage}` : null].filter(Boolean).join(", ");

  return (
    <article id={clan.id} aria-labelledby={`${clan.id}-titulo`} className="scroll-mt-24 border-t border-border/60 py-16 first:border-t-0 first:pt-0 md:py-20 md:first:pt-0">
      <header className="flex items-end gap-6">
        <FeatureImage
          src={clanImageUrl(clan.id)}
          ratio="3 / 4"
          monogram={clan.name.charAt(0)}
          frame={false}
          className="w-24 shrink-0 md:w-32"
        />
        <div className="min-w-0">
          <h2 id={`${clan.id}-titulo`} className="title-display text-4xl md:text-5xl">
            {clan.name}
          </h2>
          {clan.epithet ? <p className="mt-2 font-display text-lg text-ink-muted italic">{clan.epithet}</p> : null}
          {clan.affiliations.length > 0 ? (
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
              {clan.affiliations.map((a) => (
                <span key={a} className="marginalia text-ink-muted">
                  {AFFILIATION_LABELS[a] ?? a}
                </span>
              ))}
            </p>
          ) : null}
        </div>
      </header>

      {paragraphs.length > 0 ? (
        <div className="prose-lore mt-10 max-w-[64ch]">
          {paragraphs.map((p, i) => (
            <p key={i} className={i === 0 ? "drop-cap-lore" : undefined}>
              {p}
            </p>
          ))}
        </div>
      ) : null}

      <dl className="mt-12 grid gap-px overflow-hidden rounded-sm border border-border/60 bg-border/60 md:grid-cols-3">
        <div className="bg-background p-6">
          <dt className="marginalia">Disciplinas</dt>
          <dd className="mt-4">
            <ul className="space-y-1.5 font-display text-xl text-foreground">
              {clan.disciplines.map((d) => (
                <li key={d}>{DISCIPLINE_LABELS[d] ?? d}</li>
              ))}
            </ul>
          </dd>
        </div>
        <div className="bg-background p-6">
          <dt className="marginalia">Dons</dt>
          <dd className="mt-4 text-pretty text-sm leading-relaxed text-ink-muted">{clan.strengths ?? "—"}</dd>
        </div>
        <div className="bg-background p-6">
          <dt className="marginalia text-accent-crimson-bright">Perdição</dt>
          <dd className="mt-4 text-pretty text-sm leading-relaxed text-ink-muted">{clan.bane ?? "—"}</dd>
        </div>
      </dl>

      {source ? <p className="mt-4 text-xs text-ink-muted">Fonte: {source}</p> : null}
    </article>
  );
}

export default async function CodicePage() {
  const clans = await getCodexClans();

  return clans.length === 0 ? (
    <div className="py-24 text-center">
      <LoreDivider className="mx-auto mb-8 max-w-xs" />
      <p className="text-ink-muted">Os registros dos clãs não puderam ser carregados agora. Tente de novo em instantes.</p>
    </div>
  ) : (
    <div className="grid gap-12 lg:grid-cols-[220px_1fr] lg:gap-16">
      {/* Índice dos clãs, fixo no desktop */}
      <nav aria-label="Clãs" className="lg:sticky lg:top-24 lg:self-start">
        <p className="marginalia mb-4">{clans.length} clãs</p>
        <ol className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-1">
          {clans.map((clan) => (
            <li key={clan.id}>
              <a
                href={`#${clan.id}`}
                className="group flex items-center gap-3 border-b border-border/40 py-2.5 font-display text-lg text-ink-muted transition-colors hover:text-foreground"
              >
                <span
                  aria-hidden="true"
                  className="size-1 rotate-45 bg-ornament-gold/40 transition-all group-hover:size-1.5 group-hover:bg-ornament-gold"
                />
                {clan.name}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="min-w-0">
        {clans.map((clan) => (
          <ClanDossier key={clan.id} clan={clan} />
        ))}
      </div>
    </div>
  );
}
