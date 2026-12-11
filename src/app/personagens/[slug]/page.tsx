import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { OrnateFrame } from "@/components/vermillion/ornate-frame";
import { LINEAGE_LABELS, DISCIPLINE_LABELS } from "@/lib/v5-labels";
import { getPublicCharacterBySlug } from "@/lib/public-gallery";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublicCharacterBySlug(slug);
  if (!result) return { title: "Personagem não encontrado" };

  const { character } = result;
  return {
    title: character.name,
    description: character.concept ?? "Um personagem da crônica Vermillion.",
    openGraph: {
      title: `${character.name} — Vermillion`,
      description: character.concept ?? "Um personagem da crônica Vermillion.",
    },
  };
}

export default async function PersonagemPublicoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getPublicCharacterBySlug(slug);
  if (!result) notFound();

  const { character, clan, owner, portraitUrl } = result;
  const lineageLabel = character.lineage === "clan" ? (clan?.name ?? character.clan_id) : LINEAGE_LABELS[character.lineage];

  const fields: [string, string | null | undefined][] = [
    ["Nome social", character.social_name],
    ["Idade aparente", character.apparent_age ? `${character.apparent_age} anos` : null],
    ["Nacionalidade", character.nationality],
    ["Ocupação mortal", character.occupation],
    ["Ambição", character.ambition],
    ["Desejo", character.desire],
  ];
  const longFields: [string, string | null | undefined][] = [
    ["Aparência", character.appearance],
    ["Personalidade", character.personality],
  ];

  return (
    <GothicShell>
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-24 sm:px-6 md:pt-20">
        <Link href="/personagens" className="link-gilded text-sm text-ink-muted">
          Voltar para Os Condenados
        </Link>

        <div className="mt-10 grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
          {/* Retrato */}
          <div className="md:sticky md:top-24 md:self-start">
            <div className="relative aspect-[3/4] overflow-hidden rounded-sm border border-ornament-gold/40 bg-surface-wine shadow-[0_32px_64px_-32px_color-mix(in_oklab,var(--accent-crimson-deep)_80%,transparent)]">
              {portraitUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- URL assinada e efêmera, não compensa next/image
                <img src={portraitUrl} alt={`Retrato de ${character.name}`} className="size-full object-cover" />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex size-full items-center justify-center"
                  style={{
                    background:
                      "radial-gradient(ellipse 70% 60% at 50% 40%, color-mix(in oklab, var(--accent-crimson-deep) 30%, transparent), transparent 70%)",
                  }}
                >
                  <span className="font-display text-[10rem] leading-none text-ornament-gold/40">{character.name.charAt(0)}</span>
                </div>
              )}
              <OrnateFrame size="md" className="m-3" />
            </div>
          </div>

          {/* Dossiê */}
          <div className="min-w-0">
            <span className="marginalia">{lineageLabel}</span>
            <h1 className="mt-3 font-display text-5xl leading-[1.02] font-medium text-foreground md:text-7xl">
              {character.name}
            </h1>
            {owner?.username ? (
              <Link href={`/u/${owner.username}`} className="link-gilded mt-3 inline-block text-sm text-ink-muted">
                por @{owner.username}
              </Link>
            ) : null}

            {character.concept ? (
              <p className="mt-8 font-display text-2xl leading-snug text-ink-ivory/90 md:text-[1.75rem]">
                {character.concept}
              </p>
            ) : null}

            <div className="gold-rule my-10" />

            <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
              {fields.map(([label, value]) =>
                value ? (
                  <div key={label}>
                    <dt className="marginalia text-ink-muted">{label}</dt>
                    <dd className="mt-1.5 text-foreground">{value}</dd>
                  </div>
                ) : null
              )}
            </dl>

            {longFields.some(([, v]) => v) ? (
              <dl className="mt-10 space-y-8">
                {longFields.map(([label, value]) =>
                  value ? (
                    <div key={label}>
                      <dt className="marginalia text-ink-muted">{label}</dt>
                      <dd className="mt-2 max-w-[65ch] text-pretty leading-relaxed text-foreground/90">{value}</dd>
                    </div>
                  ) : null
                )}
              </dl>
            ) : null}

            {clan ? (
              <aside className="mt-12 rounded-sm border border-border/70 bg-surface-ebony/70 p-6">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="font-display text-2xl text-foreground">{clan.name}</h2>
                  <Link href={`/codice#${character.clan_id}`} className="link-gilded shrink-0 text-xs text-ink-muted">
                    Ler no Códice
                  </Link>
                </div>
                {clan.disciplines ? (
                  <p className="mt-2 text-sm text-ornament-gold">
                    {(clan.disciplines as string[]).map((d) => DISCIPLINE_LABELS[d] ?? d).join(", ")}
                  </p>
                ) : null}
                {clan.bane_summary ? <p className="mt-3 text-sm text-ink-muted">{clan.bane_summary}</p> : null}
              </aside>
            ) : null}
          </div>
        </div>
      </div>
    </GothicShell>
  );
}
