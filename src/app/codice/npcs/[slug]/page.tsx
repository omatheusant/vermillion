import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { FeatureImage } from "@/components/vermillion/feature-image";
import { LoreDivider } from "@/components/vermillion/lore-divider";
import { NpcRichText } from "@/components/vermillion/npc-rich-text";
import { getPublishedNpcBySlug } from "@/lib/npcs";
import { NPC_GROUPS } from "@/lib/npc-groups";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const npc = await getPublishedNpcBySlug(slug);
  if (!npc) return { title: "NPC não encontrado" };
  return { title: npc.name, description: npc.role ?? `Um NPC da crônica Vermillion.` };
}

/**
 * Verbete público do NPC. Lê só `npcs` publicados (getPublishedNpcBySlug);
 * seções dos narradores e notas moram em outras tabelas, fora do alcance
 * desta página.
 */
export default async function NpcPublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const npc = await getPublishedNpcBySlug(slug);
  if (!npc) notFound();

  const facts = [
    ["Grupo", NPC_GROUPS[npc.group].label],
    ["Clã", npc.clanName],
    ["Domínio", npc.domain],
  ].filter((f): f is [string, string] => !!f[1]);

  return (
    <GothicShell>
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-24 sm:px-6 md:pt-20">
        <Link href="/codice/npcs" className="link-gilded text-sm text-ink-muted">
          Voltar aos NPCs
        </Link>

        <div className="mt-10 grid gap-10 md:grid-cols-[minmax(0,320px)_1fr] md:gap-14">
          <div className="space-y-4 md:sticky md:top-24 md:self-start">
            <FeatureImage
              src={npc.portraitUrl ?? ""}
              ratio="3 / 4"
              monogram={npc.name.charAt(0)}
              position="center 18%"
              frame={false}
              className="mx-auto w-full max-w-[320px]"
            />
            {npc.galleryUrls.length > 0 ? (
              <ul className="grid grid-cols-3 gap-2">
                {npc.galleryUrls.map((url, i) => (
                  <li key={url}>
                    <a href={url} target="_blank" rel="noreferrer" aria-label={`Abrir imagem ${i + 2} de ${npc.name}`}>
                      <FeatureImage src={url} ratio="1 / 1" frame={false} position="center 18%" className="shadow-none" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <article className="min-w-0">
            <h1 className="title-display text-5xl md:text-6xl">{npc.name}</h1>
            {npc.role ? <p className="mt-4 max-w-2xl text-pretty text-lg text-ink-muted">{npc.role}</p> : null}

            {facts.length > 0 ? (
              <dl className="mt-8 flex flex-wrap gap-px overflow-hidden rounded-sm border border-border/60 bg-border/60">
                {facts.map(([label, value]) => (
                  <div key={label} className="min-w-[180px] flex-1 bg-background/90 px-5 py-4">
                    <dt className="marginalia">{label}</dt>
                    <dd className="mt-2 text-sm text-foreground">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            {npc.quote ? (
              <blockquote className="mt-10 font-display text-2xl leading-snug text-ink-ivory italic md:text-[1.7rem]">
                “{npc.quote}”
              </blockquote>
            ) : null}

            {npc.sections.length > 0 ? (
              <>
                <LoreDivider className="my-12 max-w-xs" />
                <div className="max-w-[68ch] space-y-12">
                  {npc.sections.map((s, i) => (
                    <section key={i} aria-labelledby={`secao-${i}`}>
                      <h2 id={`secao-${i}`} className="font-display text-3xl text-foreground">
                        {s.title}
                      </h2>
                      <NpcRichText body={s.body} className="mt-4" />
                    </section>
                  ))}
                </div>
              </>
            ) : null}
          </article>
        </div>
      </div>
    </GothicShell>
  );
}
