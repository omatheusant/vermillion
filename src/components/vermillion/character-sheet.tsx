"use client";

import type { ReactNode } from "react";
import { CourtStatus } from "./court-status";
import { Brain, BicepsFlexed, UsersRound, ShieldAlert, ShieldCheck, Heart, Flame, Activity, Fingerprint, BookOpen, Droplet, Gem, HeartPulse, Sparkles, Swords, TrendingUp, UserRound } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { StatusBadge } from "@/components/vermillion/status-badge";
import { DropCapLore } from "@/components/vermillion/drop-cap-lore";
import { DotRating } from "@/components/vermillion/dot-rating";
import { TrackMeter } from "@/components/vermillion/track-meter";
import { XpLedger, type XpLedgerEntry } from "@/components/vermillion/xp-ledger";
import { ATTRIBUTE_LABELS, SKILL_LABELS, DISCIPLINE_LABELS, SECT_LABELS, LINEAGE_LABELS } from "@/lib/v5-labels";
import { ATTRIBUTE_CATEGORY, ATTRIBUTE_IDS, SKILL_IDS, type AttributeId, type SkillId } from "@/domain/v5";
import type { Tables } from "@/lib/supabase/database.types";

export interface CharacterSheetData {
  character: Pick<Tables<"characters">, "id" | "name" | "clan_id" | "lineage" | "status" | "visibility" | "sect" | "ruleset_version" | "slug">;
  clanName: string | null;
  portraitUrl?: string | null;
  courtScore?: number | null;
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
  powers?: SheetPower[] | null;
  xpEntries?: XpLedgerEntry[];
}

const CATEGORY_ICONS = { physical: BicepsFlexed, social: UsersRound, mental: Brain };
const ATTRIBUTE_GROUP_LABEL = { physical: "Físicos", social: "Sociais", mental: "Mentais" } as const;
const SKILL_GROUPS: { label: string; category: keyof typeof CATEGORY_ICONS; ids: readonly SkillId[] }[] = [
  { label: "Físicas", category: "physical", ids: SKILL_IDS.slice(0, 9) },
  { label: "Sociais", category: "social", ids: SKILL_IDS.slice(9, 18) },
  { label: "Mentais", category: "mental", ids: SKILL_IDS.slice(18) },
];

const TABS: { value: string; label: string; icon: typeof UserRound }[] = [
  { value: "perfil", label: "Perfil", icon: UserRound },
  { value: "atributos", label: "Atributos", icon: Droplet },
  { value: "pericias", label: "Perícias", icon: Swords },
  { value: "disciplinas", label: "Disciplinas", icon: Sparkles },
  { value: "vantagens", label: "Vantagens", icon: Gem },
  { value: "condicao", label: "Condição", icon: HeartPulse },
  { value: "historia", label: "História", icon: BookOpen },
  { value: "evolucao", label: "Evolução", icon: TrendingUp },
];

/**
 * Dossiê completo do personagem — só para dono/staff (Ficha Viva e
 * Conselho). A galeria pública usa um componente separado e mais
 * simples porque a separação de campos privados tem que ser estrutural
 * (nunca "esconder visualmente" dado que já chegou ao client).
 */
export function CharacterSheet({ data, altar = false }: { data: CharacterSheetData; altar?: boolean }) {
  const { character, clanName, portraitUrl, details, attributes, skills, specializations, disciplines, merits, flaws, convictions, touchstones, tracks, xpEntries } = data;

  const attributeById = Object.fromEntries(attributes.map((a) => [a.attribute_id, a.value])) as Record<AttributeId, number>;
  const skillById = Object.fromEntries(skills.map((s) => [s.skill_id, s.value])) as Record<string, number>;
  const lineageLabel = character.lineage === "clan" ? (clanName ?? character.clan_id ?? "—") : LINEAGE_LABELS[character.lineage];

  const historyFields = [
    { label: "Aparência", value: details?.appearance, isPrivate: false, dropCap: false },
    { label: "Personalidade", value: details?.personality, isPrivate: false, dropCap: false },
    { label: "História humana", value: details?.human_history, isPrivate: true, dropCap: true },
    { label: "Relato do Abraço", value: details?.embrace_account, isPrivate: true, dropCap: false },
    { label: "Vida após o Abraço", value: details?.after_embrace, isPrivate: true, dropCap: false },
    { label: "Refúgio", value: details?.haven_notes, isPrivate: true, dropCap: false },
    { label: "Relações", value: details?.relationships, isPrivate: true, dropCap: false },
    { label: "Pertences", value: details?.possessions, isPrivate: true, dropCap: false },
    { label: "Notas privadas", value: details?.private_notes, isPrivate: true, dropCap: false },
  ].filter((f) => f.value);

  return (
    <div className="space-y-8">
      {altar ? (
        <header className="altar-inscription">
          <h1>{character.name || "Personagem sem nome"}</h1>
          <div className="altar-lineage">
            {lineageLabel !== "—" && <span>{lineageLabel}</span>}
            {character.sect && <span>{SECT_LABELS[character.sect]}</span>}
          </div>
          {details?.concept && <p className="narrative">{details.concept}</p>}
        </header>
      ) : (
        <header className="flex flex-col gap-6 sm:flex-row sm:items-end">
          <div
            aria-hidden="true"
            className="silver-frame relative isolate aspect-[3/4] w-36 shrink-0 overflow-hidden rounded-sm border border-ornament-gold/40 bg-surface-wine shadow-[0_20px_40px_-20px_rgba(0,0,0,0.95)] md:w-44"
          >
            <div
              className="absolute inset-0 -z-10 flex items-center justify-center font-display text-6xl text-ornament-gold/30"
              style={{
                background:
                  "radial-gradient(ellipse 70% 60% at 50% 42%, color-mix(in oklab, var(--accent-crimson-deep) 32%, transparent), transparent 72%), var(--surface-wine)",
              }}
            >
              {character.name.charAt(0)}
            </div>
            {portraitUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- URL assinada e efêmera, não compensa next/image
              <img src={portraitUrl} alt="" className="size-full object-cover" />
            ) : null}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="h-6 border-ornament-gold/50 px-2.5 text-ornament-gold">
                {lineageLabel}
              </Badge>
              {character.sect ? (
                <Badge variant="outline" className="h-6 px-2.5">
                  {SECT_LABELS[character.sect]}
                </Badge>
              ) : null}
              <StatusBadge status={character.status} />
            </div>
            <h1 className="title-display mt-3 text-4xl md:text-5xl">{character.name}</h1>
            {details?.concept ? (
              <p className="mt-2 max-w-2xl narrative text-lg leading-snug text-ink-muted">{details.concept}</p>
            ) : null}
          </div>
        </header>
      )}

      <Tabs defaultValue="perfil">
        <div className="-mx-1 overflow-x-auto border-b border-border/70 px-1 [scrollbar-width:none]">
          <TabsList variant="line" className="h-auto w-max gap-1 p-0">
            {TABS.map(({ value, label, icon: Icon }) => (
              <TabsTrigger key={value} value={value} className="gap-2 px-3 py-2.5 data-active:text-foreground">
                <Icon aria-hidden="true" className="size-4" />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {/* Perfil */}
        <TabsContent value="perfil" className={altar ? "altar-profile" : "mt-6 grid gap-6 lg:grid-cols-2"}>
          {altar && (
            <div className="altar-portrait">
              <div className="altar-medallion">
                <span aria-hidden="true">{character.name.trim().charAt(0) || "V"}</span>
                {portraitUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- Retrato privado com URL assinada de curta duração.
                  <img
                    key={portraitUrl}
                    src={portraitUrl}
                    alt={`Retrato de ${character.name}`}
                    fetchPriority="high"
                    onError={(e) => { e.currentTarget.hidden = true; }}
                  />
                )}
              </div>
            </div>
          )}
          <SheetCard title="Identidade" framed={altar}>
            <dl className="altar-identity divide-y divide-border/40">
              <Row label="Nome social" value={details?.social_name} />
              <Row label="Idade aparente" value={details?.apparent_age ? `${details.apparent_age} anos` : null} />
              <Row label="Nacionalidade" value={details?.nationality} />
              <Row label="Ocupação mortal" value={details?.occupation} />
              <Row label="Ambição" value={details?.ambition} />
              <Row label="Desejo" value={details?.desire} />
              {character.sect ? <Row label="Seita" value={SECT_LABELS[character.sect]} /> : null}
            </dl>
          </SheetCard>
          <SheetCard title="Segredos" framed={altar} isPrivate>
            <dl className="divide-y divide-border/40">
              <Row label="Nome real" value={details?.real_name} />
              <Row label="Idade real" value={details?.real_age ? `${details.real_age} anos` : null} />
              <Row label="Senhor(a)" value={details?.sire_name} />
              <Row label="Data do Abraço" value={details?.embrace_date} />
            </dl>
          </SheetCard>
          {altar && <CourtStatus key={character.id} pc={character.id} score={data.courtScore ?? null} />}
        </TabsContent>

        {/* Atributos */}
        <TabsContent value="atributos" data-sheet-tab="atributos" className="mt-6 grid gap-6 md:grid-cols-3">
          {(["physical", "social", "mental"] as const).map((category) => (
            <SheetCard framed={altar} icon={CATEGORY_ICONS[category]} key={category} title={ATTRIBUTE_GROUP_LABEL[category]}>
              <dl className="divide-y divide-border/40">
                {ATTRIBUTE_IDS.filter((id) => ATTRIBUTE_CATEGORY[id] === category).map((id) => (
                  <div key={id} className="flex items-center justify-between gap-3 py-3">
                    <dt className="font-display text-lg text-foreground">{ATTRIBUTE_LABELS[id]}</dt>
                    <dd>
                      <DotRating value={attributeById[id] ?? 0} />
                    </dd>
                  </div>
                ))}
              </dl>
            </SheetCard>
          ))}
        </TabsContent>

        {/* Perícias */}
        <TabsContent value="pericias" data-sheet-tab="pericias" className="mt-6 space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            {SKILL_GROUPS.map((group) => (
              <SheetCard framed={altar} icon={CATEGORY_ICONS[group.category]} key={group.label} title={group.label}>
                <dl className="divide-y divide-border/40">
                  {group.ids.map((id) => {
                    const value = skillById[id] ?? 0;
                    return (
                      <div key={id} className="flex items-center justify-between gap-3 py-2.5">
                        <dt className={value > 0 ? "text-sm text-foreground" : "text-sm text-ink-muted"}>{SKILL_LABELS[id]}</dt>
                        <dd>
                          <DotRating value={value} />
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </SheetCard>
            ))}
          </div>
          {specializations.length > 0 ? (
            <SheetCard framed={altar} icon={Sparkles} title="Especializações">
              <ul className="flex flex-wrap gap-2">
                {specializations.map((spec) => (
                  <li key={spec.id}>
                    <Badge variant="outline" className="h-auto gap-1.5 px-2.5 py-1 text-sm font-normal">
                      <span className="text-ink-muted">{SKILL_LABELS[spec.skill_id as SkillId] ?? spec.skill_id}:</span>
                      {spec.label}
                    </Badge>
                  </li>
                ))}
              </ul>
            </SheetCard>
          ) : null}
        </TabsContent>

        {/* Disciplinas */}
        <TabsContent value="disciplinas" data-sheet-tab="disciplinas" className="mt-6">
          {altar ? <DisciplineCollection disciplines={disciplines} powers={data.powers} /> : disciplines.length === 0 ? (
            <Empty>Nenhuma Disciplina registrada.</Empty>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {disciplines.map((d) => (
                <Card key={d.id}>
                  <CardContent className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-display text-2xl text-foreground">{DISCIPLINE_LABELS[d.discipline_id] ?? d.discipline_id}</p>
                      {d.notes ? <p className="mt-1 text-xs text-ink-muted">{d.notes}</p> : null}
                    </div>
                    <DotRating value={d.value} />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Vantagens e defeitos */}
        <TabsContent value="vantagens" data-sheet-tab="vantagens" className="mt-6 grid gap-6 md:grid-cols-2">
          <SheetCard framed={altar} icon={ShieldCheck} title="Vantagens">
            {merits.length === 0 ? (
              <p className="text-sm text-ink-muted">Nenhuma vantagem.</p>
            ) : (
              <ul className="divide-y divide-border/40">
                {merits.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="text-foreground">{m.custom_label ?? "Vantagem"}</span>
                    <DotRating value={m.dots} />
                  </li>
                ))}
              </ul>
            )}
          </SheetCard>
          <SheetCard framed={altar} icon={ShieldAlert} title="Defeitos">
            {flaws.length === 0 ? (
              <p className="text-sm text-ink-muted">Nenhum defeito.</p>
            ) : (
              <ul className="divide-y divide-border/40">
                {flaws.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="text-foreground">{f.custom_label ?? "Defeito"}</span>
                    <DotRating value={f.dots} />
                  </li>
                ))}
              </ul>
            )}
          </SheetCard>
        </TabsContent>

        {/* Condição */}
        <TabsContent value="condicao" data-sheet-tab="condicao" className="mt-6 space-y-6">
          {tracks ? (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <Stat icon={altar ? Heart : undefined} label="Humanidade" value={tracks.humanity}>
                  <DotRating value={tracks.humanity} max={10} className="flex-wrap gap-0.5" />
                </Stat>
                <Stat icon={altar ? Flame : undefined} label="Fome" value={tracks.hunger}>
                  <DotRating value={tracks.hunger} tone="crimson" />
                </Stat>
                <Stat icon={altar ? Droplet : undefined} label="Potência de Sangue" value={tracks.blood_potency} />
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                <Card className={altar ? "silver-frame" : undefined}>
                  <CardContent>
                    {altar && <Activity aria-hidden size={17} className="float-left mr-2 text-ink-muted" />}
                    <TrackMeter showDamage={altar} label="Saúde" max={tracks.health_max} superficial={tracks.health_superficial} aggravated={tracks.health_aggravated} />
                  </CardContent>
                </Card>
                <Card className={altar ? "silver-frame" : undefined}>
                  <CardContent>
                    {altar && <Activity aria-hidden size={17} className="float-left mr-2 text-ink-muted" />}
                    <TrackMeter
                      showDamage={altar}
                      label="Força de Vontade"
                      max={tracks.willpower_max}
                      superficial={tracks.willpower_superficial}
                      aggravated={tracks.willpower_aggravated}
                    />
                  </CardContent>
                </Card>
              </div>
            </>
          ) : null}
          <SheetCard framed={altar} icon={Fingerprint} title="Convicções e Pilares">
            {convictions.length === 0 ? (
              <p className="text-sm text-ink-muted">Nenhuma convicção registrada.</p>
            ) : (
              <ul className="space-y-4">
                {convictions.map((c) => {
                  const touchstone = touchstones.find((t) => t.conviction_id === c.id);
                  return (
                    <li key={c.id} className="border-l border-ornament-gold/40 pl-4">
                      <p className="font-display text-xl text-foreground">{c.label}</p>
                      {touchstone ? (
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
                          Pilar: {touchstone.name}
                          {touchstone.is_private ? <PrivateBadge /> : null}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </SheetCard>
        </TabsContent>

        {/* História */}
        <TabsContent value="historia" data-sheet-tab="historia" className="mt-6">
          {historyFields.length === 0 ? (
            <Empty framed={altar}>Nenhum texto de história escrito ainda.</Empty>
          ) : (
            <Card className={altar ? "silver-frame history-book" : "py-0"}>
              <Accordion type="multiple" defaultValue={[historyFields[0].label]} className="px-5">
                {historyFields.map((field) => (
                  <AccordionItem key={field.label} value={field.label} className="border-border/50">
                    <AccordionTrigger className="items-center py-4 font-display text-xl font-normal text-foreground hover:no-underline">
                      <span className="flex items-center gap-3">
                        {field.label}
                        {field.isPrivate ? <PrivateBadge /> : null}
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="pb-5">
                      {field.dropCap ? (
                        <DropCapLore className="text-[0.95rem]">{field.value}</DropCapLore>
                      ) : (
                        <p className="text-pretty whitespace-pre-line text-[0.95rem] leading-relaxed text-foreground/90">{field.value}</p>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </Card>
          )}
        </TabsContent>

        {/* Evolução */}
        <TabsContent value="evolucao" data-sheet-tab="evolucao" className="mt-6">
          <SheetCard framed={altar} icon={TrendingUp} title="Experiência" action={<span className="text-xs text-ink-muted">Ruleset {character.ruleset_version}</span>}>
            <XpLedger showUnit={altar} entries={xpEntries ?? []} />
          </SheetCard>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function PrivateBadge() {
  return (
    <Badge variant="outline" className="border-accent-crimson-bright/40 font-sans text-accent-crimson-bright">
      privado
    </Badge>
  );
}

type SheetPower = Pick<Tables<"character_powers">, "id" | "discipline_id" | "custom_name" | "custom_summary" | "custom_level"> & {
  reference_powers: Pick<Tables<"reference_powers">, "name" | "summary" | "level"> | null;
};

function DisciplineCollection({ disciplines, powers }: Pick<CharacterSheetData, "disciplines" | "powers">) {
  // Um poder concedido pelo Conselho pode não ter uma linha de nível associada.
  const ids = new Set([...disciplines.map(d => d.discipline_id), ...(powers ?? []).map(p => p.discipline_id)]);
  if (!ids.size) return <Empty framed>{powers === null ? "Não foi possível consultar os poderes." : "Nenhuma disciplina registrada."}</Empty>;
  return (
    <>
      {powers === null && <p role="status">Não foi possível consultar os poderes.</p>}
      <div className="power-collection">
        {[...ids].map(id => {
          const discipline = disciplines.find(d => d.discipline_id === id);
          const records = powers?.filter(p => p.discipline_id === id) ?? [];
          return (
            <SheetCard framed key={id} title={DISCIPLINE_LABELS[id] ?? id}>
              {discipline && (
                <div className="flex items-center justify-between gap-3">
                  <span>Nível {discipline.value}</span>
                  <DotRating value={discipline.value} />
                </div>
              )}
              {discipline?.notes && <p className="mt-3 whitespace-pre-wrap text-ink-muted">{discipline.notes}</p>}
              {records.map(power => {
                const reference = power.reference_powers;
                const level = power.custom_level ?? reference?.level;
                const summary = power.custom_summary ?? reference?.summary;
                return (
                  <div key={power.id} className="power-record">
                    <div className="flex justify-between gap-3">
                      <span className="font-medium">{power.custom_name ?? reference?.name ?? "Poder registrado"}</span>
                      {level != null && <small className="shrink-0">Nível {level}</small>}
                    </div>
                    {summary && <p className="mt-2 whitespace-pre-wrap text-ink-muted">{summary}</p>}
                  </div>
                );
              })}
            </SheetCard>
          );
        })}
      </div>
    </>
  );
}

function SheetCard({
  icon: Icon,
  framed,
  title,
  children,
  isPrivate,
  action,
}: {
  title: string;
  children: ReactNode;
  icon?: typeof UserRound;
  framed?: boolean;
  isPrivate?: boolean;
  action?: ReactNode;
}) {
  return (
    <Card className={framed ? "silver-frame" : undefined}>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle className="flex items-center gap-2.5 text-xl font-normal">
          {framed && Icon && <Icon size={17} aria-hidden />}
          {title}
          {isPrivate ? <PrivateBadge /> : null}
        </CardTitle>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[150px_1fr] sm:gap-6">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className={value ? "text-foreground" : "text-ink-muted/70"}>{value || "—"}</dd>
    </div>
  );
}

function Stat({ icon: Icon, label, value, children }: { icon?: typeof UserRound; label: string; value: number; children?: ReactNode }) {
  return (
    <Card className={Icon ? "silver-frame condition-stat" : undefined}>
      <CardContent>
        <p className="text-sm text-ink-muted">{Icon && <Icon size={17} aria-hidden />}{label}</p>
        <div className="mt-3 flex items-center gap-3">
          <span className="font-display text-5xl leading-none text-foreground tabular">{value}</span>
          {children}
        </div>
      </CardContent>
    </Card>
  );
}

function Empty({ children, framed }: { children: ReactNode; framed?: boolean }) {
  if (framed) return <div className="silver-frame sheet-empty"><div data-divider aria-hidden />{children}</div>;
  return <p className="rounded-sm border border-dashed border-border/70 px-6 py-12 text-center text-sm text-ink-muted">{children}</p>;
}
