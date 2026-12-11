"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import { StatusBadge } from "@/components/vermillion/status-badge";
import { DropCapLore } from "@/components/vermillion/drop-cap-lore";
import { DotRating } from "@/components/vermillion/dot-rating";
import { TrackMeter } from "@/components/vermillion/track-meter";
import { XpLedger, type XpLedgerEntry } from "@/components/vermillion/xp-ledger";
import { ATTRIBUTE_LABELS, SKILL_LABELS, DISCIPLINE_LABELS, SECT_LABELS, LINEAGE_LABELS } from "@/lib/v5-labels";
import { ATTRIBUTE_CATEGORY, ATTRIBUTE_IDS, type AttributeId } from "@/domain/v5";
import type { Tables } from "@/lib/supabase/database.types";

export interface CharacterSheetData {
  character: Pick<Tables<"characters">, "name" | "clan_id" | "lineage" | "status" | "visibility" | "sect" | "ruleset_version" | "slug">;
  clanName: string | null;
  portraitUrl?: string | null;
  details: Tables<"character_details"> | null;
  attributes: Pick<Tables<"character_attributes">, "attribute_id" | "value">[];
  skills: Pick<Tables<"character_skills">, "skill_id" | "value">[];
  specializations: Pick<Tables<"character_specializations">, "id" | "skill_id" | "label" | "is_free">[];
  disciplines: Pick<Tables<"character_disciplines">, "id" | "discipline_id" | "value" | "source" | "notes">[];
  merits: Pick<Tables<"character_advantages">, "id" | "kind" | "custom_label" | "dots" | "source">[];
  flaws: Pick<Tables<"character_flaws">, "id" | "custom_label" | "dots" | "source">[];
  convictions: Pick<Tables<"character_convictions">, "id" | "label">[];
  touchstones: Pick<Tables<"character_touchstones">, "id" | "conviction_id" | "name" | "bond" | "meaning" | "is_private">[];
  tracks: Tables<"character_tracks"> | null;
  xpEntries?: XpLedgerEntry[];
}

/**
 * Dossiê completo do personagem — só para dono/staff (Ficha Viva e
 * Conselho). A galeria pública usa um componente separado e mais
 * simples porque a separação de campos privados tem que ser estrutural
 * (nunca "esconder visualmente" dado que já chegou ao client).
 */
export function CharacterSheet({ data }: { data: CharacterSheetData }) {
  const { character, clanName, portraitUrl, details, attributes, skills, specializations, disciplines, merits, flaws, convictions, touchstones, tracks, xpEntries } = data;

  const attributeByd = Object.fromEntries(attributes.map((a) => [a.attribute_id, a.value])) as Record<AttributeId, number>;
  const lineageLabel = character.lineage === "clan" ? (clanName ?? character.clan_id ?? "—") : LINEAGE_LABELS[character.lineage];

  return (
    <div>
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-8">
        <div className="flex items-center gap-5 md:gap-6">
          {portraitUrl ? (
            <div
              aria-hidden="true"
              className="aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-sm border border-ornament-gold/40 shadow-[0_16px_32px_-16px_rgba(0,0,0,0.9)] md:w-28"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- URL assinada e efêmera, não compensa next/image */}
              <img src={portraitUrl} alt="" className="size-full object-cover" />
            </div>
          ) : null}
          <div>
            <span className="marginalia">{lineageLabel}</span>
            <h1 className="mt-2 font-display text-4xl leading-[1.05] font-medium text-foreground md:text-5xl">{character.name}</h1>
            {details?.concept ? <p className="mt-2 max-w-xl font-display text-lg leading-snug text-ink-muted md:text-xl">{details.concept}</p> : null}
          </div>
        </div>
        <StatusBadge status={character.status} />
      </header>

      <Tabs defaultValue="perfil" className="mt-8">
        <TabsList variant="line" className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="perfil">Perfil</TabsTrigger>
          <TabsTrigger value="atributos">Atributos</TabsTrigger>
          <TabsTrigger value="pericias">Perícias</TabsTrigger>
          <TabsTrigger value="disciplinas">Disciplinas</TabsTrigger>
          <TabsTrigger value="vantagens">Vantagens</TabsTrigger>
          <TabsTrigger value="condicao">Condição</TabsTrigger>
          <TabsTrigger value="historia">História</TabsTrigger>
          <TabsTrigger value="evolucao">Evolução</TabsTrigger>
        </TabsList>

        <TabsContent value="perfil" className="mt-6">
          <dl className="divide-y divide-border/40">
          <Field label="Nome social" value={details?.social_name} />
          <Field label="Idade aparente" value={details?.apparent_age?.toString()} />
          <Field label="Nacionalidade" value={details?.nationality} />
          <Field label="Ocupação mortal" value={details?.occupation} />
          <Field label="Ambição" value={details?.ambition} />
          <Field label="Desejo" value={details?.desire} />
          {character.sect ? <Field label="Seita" value={SECT_LABELS[character.sect]} /> : null}
          </dl>
          <PrivateMark />
          <dl className="divide-y divide-border/40">
          <Field label="Nome real" value={details?.real_name} />
          <Field label="Idade real" value={details?.real_age?.toString()} />
          <Field label="Senhor(a)" value={details?.sire_name} />
          <Field label="Data do Abraço" value={details?.embrace_date ?? undefined} />
          </dl>
        </TabsContent>

        <TabsContent value="atributos" className="mt-6 grid gap-8 md:grid-cols-3">
          {(["physical", "social", "mental"] as const).map((category) => (
            <div key={category}>
              <h3 className="marginalia">
                {category === "physical" ? "Físicos" : category === "social" ? "Sociais" : "Mentais"}
              </h3>
              <dl className="mt-3 divide-y divide-border/40 border-t border-border/40">
                {ATTRIBUTE_IDS.filter((id) => ATTRIBUTE_CATEGORY[id] === category).map((id) => (
                  <div key={id} className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="font-display text-lg text-foreground">{ATTRIBUTE_LABELS[id]}</dt>
                    <dd><DotRating value={attributeByd[id] ?? 0} /></dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="pericias" className="mt-6 space-y-8">
          <dl className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {skills
              .filter((s) => s.value > 0)
              .map((s) => (
                <div key={s.skill_id} className="flex items-center justify-between gap-3 border-b border-border/40 py-2.5">
                  <dt className="text-sm text-foreground">{SKILL_LABELS[s.skill_id as keyof typeof SKILL_LABELS] ?? s.skill_id}</dt>
                  <dd><DotRating value={s.value} /></dd>
                </div>
              ))}
          </dl>
          {specializations.length > 0 ? (
            <div>
              <h3 className="marginalia">Especializações</h3>
              <ul className="mt-3 space-y-1 text-sm text-ink-muted">
                {specializations.map((spec) => (
                  <li key={spec.id}>
                    {SKILL_LABELS[spec.skill_id as keyof typeof SKILL_LABELS] ?? spec.skill_id}: {spec.label}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </TabsContent>

        <TabsContent value="disciplinas" className="mt-6">
          <dl className="grid gap-x-10 sm:grid-cols-2">
            {disciplines.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-3 border-b border-border/40 py-3">
                <dt className="font-display text-xl text-foreground">{DISCIPLINE_LABELS[d.discipline_id] ?? d.discipline_id}</dt>
                <dd><DotRating value={d.value} /></dd>
              </div>
            ))}
            {disciplines.length === 0 ? <p className="text-sm text-ink-muted">Nenhuma Disciplina registrada.</p> : null}
          </dl>
        </TabsContent>

        <TabsContent value="vantagens" className="mt-6 grid gap-10 md:grid-cols-2">
          <div>
            <h3 className="marginalia">Vantagens</h3>
            <ul className="mt-3 border-t border-border/40 text-sm">
              {merits.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 border-b border-border/40 py-2.5">
                  <span className="text-foreground">{m.custom_label ?? "Vantagem"}</span>
                  <DotRating value={m.dots} />
                </li>
              ))}
              {merits.length === 0 ? <li className="py-2.5 text-ink-muted">Nenhuma vantagem.</li> : null}
            </ul>
          </div>
          <div>
            <h3 className="marginalia">Defeitos</h3>
            <ul className="mt-3 border-t border-border/40 text-sm">
              {flaws.map((f) => (
                <li key={f.id} className="flex items-center justify-between gap-3 border-b border-border/40 py-2.5">
                  <span className="text-foreground">{f.custom_label ?? "Defeito"}</span>
                  <DotRating value={f.dots} />
                </li>
              ))}
              {flaws.length === 0 ? <li className="py-2.5 text-ink-muted">Nenhum defeito.</li> : null}
            </ul>
          </div>
        </TabsContent>

        <TabsContent value="condicao" className="mt-6 space-y-6">
          {tracks ? (
            <>
              <TrackMeter label="Saúde" max={tracks.health_max} superficial={tracks.health_superficial} aggravated={tracks.health_aggravated} />
              <TrackMeter
                label="Força de Vontade"
                max={tracks.willpower_max}
                superficial={tracks.willpower_superficial}
                aggravated={tracks.willpower_aggravated}
              />
              <dl className="grid gap-px overflow-hidden rounded-sm border border-border/60 bg-border/60 sm:grid-cols-3">
                <div className="bg-background p-5">
                  <dt className="marginalia text-ink-muted">Humanidade</dt>
                  <dd className="mt-3 flex items-center gap-3">
                    <span className="font-display text-4xl leading-none text-foreground tabular">{tracks.humanity}</span>
                    <DotRating value={tracks.humanity} max={10} className="flex-wrap gap-0.5" />
                  </dd>
                </div>
                <div className="bg-background p-5">
                  <dt className="marginalia text-ink-muted">Fome</dt>
                  <dd className="mt-3 flex items-center gap-3">
                    <span className="font-display text-4xl leading-none text-foreground tabular">{tracks.hunger}</span>
                    <DotRating value={tracks.hunger} tone="crimson" />
                  </dd>
                </div>
                <div className="bg-background p-5">
                  <dt className="marginalia text-ink-muted">Potência de Sangue</dt>
                  <dd className="mt-3 font-display text-4xl leading-none text-foreground tabular">{tracks.blood_potency}</dd>
                </div>
              </dl>
            </>
          ) : null}
          <div>
            <h3 className="marginalia">Convicções e Pilares</h3>
            <ul className="mt-3 space-y-3">
              {convictions.map((c) => {
                const touchstone = touchstones.find((t) => t.conviction_id === c.id);
                return (
                  <li key={c.id} className="border-l border-ornament-gold/40 pl-4 text-sm">
                    <p className="font-display text-lg text-foreground">{c.label}</p>
                    {touchstone ? (
                      <p className="text-ink-muted">
                        Pilar: {touchstone.name} {touchstone.is_private ? "(privado)" : ""}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        </TabsContent>

        <TabsContent value="historia" className="mt-6 space-y-4">
          <Field label="Aparência" value={details?.appearance} block />
          <Field label="Personalidade" value={details?.personality} block />
          <PrivateMark />
          <Field label="História humana" value={details?.human_history} block dropCap />
          <Field label="Relato do Abraço" value={details?.embrace_account} block />
          <Field label="Vida após o Abraço" value={details?.after_embrace} block />
          <Field label="Refúgio" value={details?.haven_notes} block />
          <Field label="Relações" value={details?.relationships} block />
          <Field label="Pertences" value={details?.possessions} block />
          <Field label="Notas privadas" value={details?.private_notes} block />
        </TabsContent>

        <TabsContent value="evolucao" className="mt-6">
          <p className="mb-3 text-xs text-ink-muted">Versão do ruleset: {character.ruleset_version}</p>
          <XpLedger entries={xpEntries ?? []} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/** Divisor que separa o que só o dono e o Conselho veem. */
function PrivateMark() {
  return (
    <div className="mt-8 mb-2 flex items-center gap-3">
      <span className="marginalia text-accent-crimson-bright">Privado</span>
      <span aria-hidden="true" className="h-px flex-1 bg-accent-crimson-bright/25" />
    </div>
  );
}

function Field({ label, value, block, dropCap }: { label: string; value?: string | null; block?: boolean; dropCap?: boolean }) {
  if (!value) return null;
  if (!block) {
    return (
      <div className="grid gap-1 py-3 sm:grid-cols-[200px_1fr] sm:gap-6">
        <dt className="text-sm text-ink-muted">{label}</dt>
        <dd className="text-foreground">{value}</dd>
      </div>
    );
  }
  return (
    <VelvetCard>
      <p className="marginalia text-ink-muted">{label}</p>
      {dropCap ? (
        <DropCapLore className="mt-3 text-[0.95rem]">{value}</DropCapLore>
      ) : (
        <p className="mt-3 text-pretty whitespace-pre-line text-[0.95rem] leading-relaxed text-foreground/90">{value}</p>
      )}
    </VelvetCard>
  );
}
