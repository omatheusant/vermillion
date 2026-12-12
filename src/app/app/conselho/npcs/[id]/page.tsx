import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Eye, Lock, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeatureImage } from "@/components/vermillion/feature-image";
import { NpcRichText } from "@/components/vermillion/npc-rich-text";
import { NpcDeleteButton } from "@/components/vermillion/npc-delete-button";
import { NpcNotesPanel } from "@/components/vermillion/npc-notes-panel";
import { requireCouncilStaff } from "@/lib/council";
import { getCouncilNpc, getNpcNotes } from "@/lib/npcs";
import { NPC_GROUPS } from "@/lib/npc-groups";

export default async function ConselhoNpcPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await requireCouncilStaff();
  const [npc, notes] = await Promise.all([getCouncilNpc(supabase, id), getNpcNotes(supabase, id)]);
  if (!npc) notFound();

  const published = npc.status === "published";

  return (
    <div>
      <Link href="/app/conselho/npcs" className="link-gilded text-sm text-ink-muted">
        Voltar aos NPCs
      </Link>

      <header className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end">
        <div tabIndex={npc.vampirePortraitUrl ? 0 : undefined} className="group w-32 shrink-0 rounded-sm outline-none sm:w-40">
          <FeatureImage
            src={npc.portraitUrl ?? ""}
            hoverSrc={npc.vampirePortraitUrl}
            ratio="3 / 4"
            monogram={npc.name.charAt(0)}
            frame={false}
            position="center 18%"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2">
            <span
              className={
                published
                  ? "inline-flex items-center gap-1.5 rounded-full border border-ornament-gold/50 px-2.5 py-1 font-badge text-[0.6rem] uppercase tracking-[0.1em] text-ornament-gold"
                  : "inline-flex items-center gap-1.5 rounded-full border border-accent-crimson-bright/50 px-2.5 py-1 font-badge text-[0.6rem] uppercase tracking-[0.1em] text-accent-crimson-bright"
              }
            >
              {published ? "Publicado no Códice" : "Rascunho"}
            </span>
            <span className="inline-flex items-center rounded-full border border-border px-2.5 py-1 font-badge text-[0.6rem] uppercase tracking-[0.1em] text-ink-muted">
              {NPC_GROUPS[npc.group].label}
            </span>
          </div>
          <h1 className="mt-3 font-display text-4xl font-medium text-foreground md:text-5xl">{npc.name}</h1>
          {npc.role ? <p className="mt-2 max-w-2xl text-sm text-ink-muted">{npc.role}</p> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {published ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/codice/npcs/${npc.slug}`} target="_blank">
                <ExternalLink className="size-3.5" /> Ver no Códice
              </Link>
            </Button>
          ) : null}
          <Button asChild size="sm">
            <Link href={`/app/conselho/npcs/${npc.id}/editar`}>
              <Pencil className="size-3.5" /> Editar
            </Link>
          </Button>
          <NpcDeleteButton npcId={npc.id} name={npc.name} />
        </div>
      </header>

      <div className="mt-10 grid gap-10 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-8">
          {/* O que os jogadores veem */}
          <section
            aria-labelledby="zona-publica"
            className="rounded-sm border border-border/70 border-t-2 border-t-ornament-gold/70 bg-card/85 p-5 backdrop-blur-sm md:p-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="zona-publica" className="flex items-center gap-2 font-display text-2xl text-foreground">
                <Eye className="size-5 text-ornament-gold" aria-hidden="true" />
                O que os jogadores veem
              </h2>
              <p className="text-xs text-ink-muted">{published ? "Visível no Códice agora." : "Fica visível ao publicar."}</p>
            </div>

            <dl className="mt-6 grid gap-x-8 gap-y-4 text-sm sm:grid-cols-3">
              <Field label="Clã" value={npc.clanName} />
              <Field label="Domínio" value={npc.domain} />
              <Field label="Ordem" value={String(npc.sortOrder)} />
            </dl>

            {npc.quote ? (
              <blockquote className="mt-6 border-l-2 border-ornament-gold/40 pl-4 font-display text-xl text-ink-ivory italic">
                “{npc.quote}”
              </blockquote>
            ) : null}

            {npc.sections.length === 0 ? (
              <p className="mt-6 text-sm text-ink-muted">Nenhuma seção pública. No Códice aparecem só a identidade e as imagens.</p>
            ) : (
              <div className="mt-8 space-y-8">
                {npc.sections.map((s, i) => (
                  <article key={i}>
                    <h3 className="font-display text-xl text-foreground">{s.title}</h3>
                    <NpcRichText body={s.body} className="mt-3" />
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Só narradores */}
          <section
            aria-labelledby="zona-privada"
            className="rounded-sm border border-border/70 border-t-2 border-t-accent-crimson-bright/70 bg-[color-mix(in_oklab,var(--accent-crimson-deep)_7%,var(--card))] p-5 backdrop-blur-sm md:p-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="zona-privada" className="flex items-center gap-2 font-display text-2xl text-foreground">
                <Lock className="size-5 text-accent-crimson-bright" aria-hidden="true" />
                Só para os narradores
              </h2>
              <p className="text-xs text-ink-muted">Nunca aparece no Códice.</p>
            </div>

            {npc.privateSections.length === 0 ? (
              <p className="mt-6 text-sm text-ink-muted">Nenhuma seção reservada aos narradores.</p>
            ) : (
              <div className="mt-8 space-y-8">
                {npc.privateSections.map((s, i) => (
                  <article key={i}>
                    <h3 className="font-display text-xl text-foreground">{s.title}</h3>
                    <NpcRichText body={s.body} className="mt-3" />
                  </article>
                ))}
              </div>
            )}

            {npc.sourceUrl ? (
              <p className="mt-8 border-t border-border/50 pt-4 text-xs text-ink-muted">
                Importado do Discord:{" "}
                <a href={npc.sourceUrl} target="_blank" rel="noreferrer" className="link-gilded">
                  abrir tópico original
                </a>
              </p>
            ) : null}
          </section>
        </div>

        <aside className="xl:sticky xl:top-24 xl:self-start">
          <NpcNotesPanel npcId={npc.id} notes={notes} />
        </aside>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">{label}</dt>
      <dd className="mt-1 text-foreground">{value || "—"}</dd>
    </div>
  );
}
