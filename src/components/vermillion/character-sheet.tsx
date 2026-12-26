"use client";

import { realAgeLabel, calendar, readCreation, resolveCreation, origins, type Specialty } from "@/domain/v5/creation";
import { bloodEffects } from "@/domain/v5/blood-effects";
import { predators } from "@/domain/v5/predators";
import { bookReference, powers as catalog, ceremonies, rituals } from "@/domain/v5/catalog";
import { AdvantageReference } from "./advantage-reference";
import { advantageName } from "@/domain/v5/advantages-guide";
import { calculateXpCost } from "@/domain/v5/calculate-xp-cost";
import { caitiffCurse, caitiffRules, displayedTraits } from "@/domain/v5/advantage-rules";
import { GuideReference, guideEntry } from "./guide-reference";
import type { DisciplineId } from "@/domain/v5/types";
import type { ReactNode } from "react";
import "./vitae.css";
import { trustLabel, type NpcLink } from "@/lib/night";
import { npcImageUrl } from "@/lib/npc-groups";
import Image from "next/image";
import { CourtStatus } from "./court-status";
import { Brain, BicepsFlexed, UsersRound, ShieldAlert, ShieldCheck, Heart, Flame, Activity, Fingerprint, BookOpen, Droplet, Gem, HeartPulse, Sparkles, Swords, TrendingUp, UserRound } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { StatusBadge } from "@/components/vermillion/status-badge";
import { StoryText } from "./story-text";
import { DotRating } from "@/components/vermillion/dot-rating";
import { TrackMeter } from "@/components/vermillion/track-meter";
import { XpLedger, type XpLedgerEntry } from "@/components/vermillion/xp-ledger";
import { ATTRIBUTE_LABELS, SKILL_LABELS, DISCIPLINE_LABELS, SECT_LABELS, LINEAGE_LABELS } from "@/lib/v5-labels";
import { ATTRIBUTE_CATEGORY, ATTRIBUTE_IDS, SKILL_IDS, type AttributeId, type SkillId } from "@/domain/v5";
import type { Tables } from "@/lib/supabase/database.types";

export interface CharacterSheetData {
  budget?: {merits:number;flaws:number};
  character: Pick<Tables<"characters">, "id" | "name" | "clan_id" | "lineage" | "status" | "visibility" | "sect" | "ruleset_version" | "slug">;
  clanName: string | null;
  clanDisciplines?: string[];
  portraitUrl?: string | null;
  npcLinks?: NpcLink[];
  chronicleName?: string;
  tenets?: string;
  bane?: string | null;
  referenceDate?: string;
  courtScore?: number | null;
  details: (Tables<"character_details"> & { declared_clan?: { name: string } | null }) | null;
  attributes: Pick<Tables<"character_attributes">, "attribute_id" | "value">[];
  skills: Pick<Tables<"character_skills">, "skill_id" | "value">[];
  specializations: Pick<Tables<"character_specializations">, "id" | "skill_id" | "label" | "is_free" | "origin">[];
  disciplines: Pick<Tables<"character_disciplines">, "id" | "discipline_id" | "value" | "source" | "notes">[];
  merits: (Pick<Tables<"character_advantages">, "id" | "kind" | "custom_label" | "dots" | "source"> & {original_label?:string|null})[];
  flaws: (Pick<Tables<"character_flaws">, "id" | "custom_label" | "dots" | "source"> & {original_label?:string|null})[];
  convictions: Pick<Tables<"character_convictions">, "id" | "label">[];
  touchstones: Pick<Tables<"character_touchstones">, "id" | "conviction_id" | "name" | "bond" | "meaning" | "is_private" | "status">[];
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
  const { character, clanName, portraitUrl, details, attributes, skills, merits, flaws, convictions, touchstones, xpEntries } = data;
  const choices = readCreation(details?.creation_choices);
  const creation = resolveCreation(choices, data.disciplines.map(d => ({disciplineId:d.discipline_id as DisciplineId, value:d.value})),
    character.clan_id, data.tracks?.blood_potency ?? 1, {}, character.lineage === "thin_blood");
  const { bonus } = creation;
  const hasChoices = details?.creation_choices != null;
  const meritRows = displayedTraits(merits, bonus.merits, hasChoices);
  const flawRows = displayedTraits(flaws, bonus.flaws, hasChoices);
  const { answers } = choices.hunt;
  const predatorDetails = new Map([
    ["Aliados", answers.who],
    ["Inimigos", answers.enemyName],
    ["Exclusão de Presa", answers.excluded],
    ["Fama", choices.hunt.type === "osiris" ? answers.audience : answers.scene],
  ]);
  const method = predators.find(p => p.id === choices.hunt.type);
  const tracks = data.tracks && {
    ...data.tracks, humanity: data.tracks.humanity + bonus.humanity,
    blood_potency: character.lineage === "thin_blood" ? 0 : data.tracks.blood_potency + bonus.potency,
  };
  const specializations = [...data.specializations];
  if (bonus.specialty?.label) specializations.push({id:"predator",origin:"predator",is_free:true,skill_id:bonus.specialty.skillId,label:bonus.specialty.label});
  const disciplines = [...data.disciplines];
  if (bonus.discipline) {
    const id = bonus.discipline;
    const i = disciplines.findIndex(d => d.discipline_id === id);
    if (i >= 0) disciplines[i] = { ...disciplines[i], value: disciplines[i].value+1,
      notes: [disciplines[i].notes, disciplines[i].value + " de base + 1 do predador"].filter(Boolean).join(" · ") };
    else disciplines.push({ id:"predator",discipline_id:id,value:1,notes:"1 do predador",
      source:character.lineage === "caitiff" ? "caitiff" : data.clanDisciplines?.includes(id) ? "clan" : "out_of_clan" });
  }
  const powers = [...(data.powers ?? [])];
  for (const p of creation.selected) {
    if (!powers.some(row => row.discipline_id === p.discipline && [p.name, p.alias, guideEntry(p.id)?.previous].includes(row.reference_powers?.name ?? row.custom_name ?? "")))
      powers.push({ id:p.id,discipline_id:p.discipline,custom_name:p.name,custom_level:p.level,custom_summary:bookReference(p.source),reference_powers:null });
  }
  const age = calendar(details?.birth_date ?? "", details?.embrace_date ?? "", "").age ?? details?.embrace_age;
  const ritual = rituals.find(r => r.id === choices.ritual);
  const ceremony = ceremonies.find(c => c.id === choices.ceremony);

  const attributeById = Object.fromEntries(attributes.map((a) => [a.attribute_id, a.value])) as Record<AttributeId, number>;
  const skillById = Object.fromEntries(skills.map((s) => [s.skill_id, s.value])) as Record<string, number>;
  const granted = bonus.specialty && !skillById[bonus.specialty.skillId] ? bonus.specialty.skillId : null;
  if (granted) skillById[granted] = 1;
  const trueLineage = character.lineage === "clan" ? (clanName ?? character.clan_id ?? "—") : LINEAGE_LABELS[character.lineage];
  const concealed = character.lineage !== "clan" && !!details?.public_clan_id;
  const lineageLabel = concealed ? details.declared_clan?.name ?? details.public_clan_id : trueLineage;

  const historyFields = [
    { label: "Aparência", value: details?.appearance, isPrivate: false, dropCap: false },
    { label: "Personalidade", value: details?.personality, isPrivate: false, dropCap: false },
    { label: "História pública", value: details?.public_story, isPrivate: false, dropCap: false },
    { label: "História humana", value: details?.human_history, isPrivate: true, dropCap: true },
    { label: "Relato do Abraço", value: details?.embrace_account, isPrivate: true, dropCap: false },
    { label: "Vida após o Abraço", value: details?.after_embrace, isPrivate: true, dropCap: false },
    { label: "Refúgio", value: details?.haven_notes, isPrivate: true, dropCap: false },
    { label: "Relações", value: details?.relationships, isPrivate: true, dropCap: false },
    { label: "Pertences", value: details?.possessions, isPrivate: true, dropCap: false },
    { label: "Notas privadas", value: details?.private_notes, isPrivate: true, dropCap: false },
  ].filter((f) => f.value);

  return (
    <div className="min-w-0 space-y-8">
      {altar ? (
        <header className="altar-inscription">
          <h1>{character.name || "Personagem sem nome"}</h1>
          <div className="altar-lineage">
            {lineageLabel !== "—" && <span>{lineageLabel}</span>}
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
              <StatusBadge status={character.status} />
            </div>
            <h1 className="title-display mt-3 text-4xl md:text-5xl">{character.name}</h1>
            {details?.concept ? (
              <p className="mt-2 max-w-2xl narrative text-lg leading-snug text-ink-muted">{details.concept}</p>
            ) : null}
          </div>
        </header>
      )}

      <p className="text-sm text-ink-muted">Na ficha pública, visitantes veem o retrato, o clã apresentado, a identidade, os traços distintivos, a aparência, a personalidade e a história pública. Os demais dados ficam restritos a você e à narração.</p>
      <Tabs defaultValue="perfil">
        <div className="-mx-1 overflow-x-auto border-b border-border/70 px-1 [scrollbar-width:none]">
          <TabsList variant="line" className="h-auto w-max gap-1 p-0">
            {TABS.map(({ value, label, icon: Icon }) => (
              <TabsTrigger key={value} value={value} className="gap-2 px-3 py-2.5 data-active:text-foreground">
                <Icon aria-hidden="true" className="size-4" />
                {label}
                {value !== "perfil" && value !== "historia" && <span className="sr-only"> (privado)</span>}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {/* Perfil */}
        <TabsContent value="perfil" className={altar ? "altar-profile" : "mt-6 grid gap-6 lg:grid-cols-2"}>
          {altar && (
            <div className="altar-center">
              <div className="altar-portrait">
                <span aria-hidden="true">{character.name.trim().charAt(0) || "V"}</span>
                {portraitUrl && (
                  <div className="altar-art vitae" key={portraitUrl}>
                    <span className="vitae-sparks" aria-hidden />
                    {/* eslint-disable-next-line @next/next/no-img-element -- Retrato privado com URL assinada. */}
                    <img
                      src={portraitUrl}
                      alt={`Retrato de ${character.name}`}
                      fetchPriority="high"
                      onLoad={({ currentTarget: image }) => {
                        image.parentElement?.style.setProperty("--art-ratio", String(image.naturalWidth / image.naturalHeight));
                      }}
                      onError={(e) => { e.currentTarget.hidden = true; }}
                    />
                    <span className="altar-thorns" aria-hidden />
                    <span className="altar-reflections" aria-hidden />
                  </div>
                )}
              </div>
              <CourtStatus key={`${character.id}:${data.courtScore}`} pc={character.id} score={data.courtScore ?? null} />
            </div>
          )}
          <SheetCard title="Identidade" framed={altar} isPrivate={false}>
            <dl className="altar-identity divide-y divide-border/40">
              <Row label="Crônica" value={data.chronicleName} />
              <Row label="Nome social" value={details?.social_name} />
              <Row label="Idade aparente" value={details?.apparent_age ? `${details.apparent_age} anos` : null} />
              <Row label="Nacionalidade" value={details?.nationality} />
              <Row label="Ocupação mortal" value={details?.occupation} />
              <Row label="Clã exibido em público" value={lineageLabel} />
              <Row formatted label="Traços distintivos" value={details?.distinguishing_features} />
            </dl>
          </SheetCard>
          <SheetCard title="Segredos" framed={altar} isPrivate>
            <dl className="divide-y divide-border/40">
              <Row label="Linhagem verdadeira" value={trueLineage} />
              <Row label="Seita" value={character.sect ? SECT_LABELS[character.sect] : null} />
              <Row label="Ambição" value={details?.ambition} />
              <Row label="Desejo" value={details?.desire} />
              {concealed && <Row label="Identidade verdadeira" value="Oculta" />}
              <Row label="Nome real" value={details?.real_name} />
              <Row label="Idade real" value={realAgeLabel(details?.birth_date, data.referenceDate, details?.real_age)} />
              <Row label="Geração" value={details?.generation ? details.generation + "ª" : null} />
              <Row label="Senhor(a)" value={details?.sire_name} />
              <Row label="Nascimento" value={details?.birth_date} />
              <Row label="Data do Abraço" value={details?.embrace_date} />
              <Row label="Idade ao ser Abraçado" value={age == null ? "Desconhecida" : age + " anos"} />
            </dl>
          </SheetCard>
          <SheetCard title="Crônica e linhagem" framed={altar} isPrivate wide>
            <dl className="sheet-chronicle grid gap-5 md:grid-cols-2">
              <Row label="Princípios da crônica" value={data.tenets || "A definir pelo Conselho"} />
              <Row label="Perdição" value={character.lineage === "caitiff" ? caitiffCurse : data.bane || (character.lineage === "clan" ? "Não informada" : "Sem clã")} />
              {character.lineage === "caitiff" && (
                <div className="col-span-full border-t border-border/40 pt-4">
                  <dt className="text-sm text-ink-muted">Regras de linhagem</dt>
                  <dd><ul className="list-disc space-y-1 pl-5">
                    {caitiffRules.map(rule => <li key={rule}>{rule}</li>)}
                  </ul></dd>
                </div>
              )}
            </dl>
          </SheetCard>
          {altar && !!data.npcLinks?.length && (
            <SheetCard title="Vínculos com NPCs" framed isPrivate wide>
              <ul className="divide-y divide-border/40">
                {data.npcLinks.map(({ id, name, path, score }) => (
                  <li key={id} className="flex items-center gap-3 py-2">
                    {path ? <Image unoptimized src={npcImageUrl(path)!} alt="" width={44} height={52}
                      className="h-13 w-11 rounded-sm object-cover object-top" /> : <UserRound aria-hidden className="w-11 text-ink-muted" />}
                    <div className="min-w-0 break-words">
                      <strong>{name}</strong>
                      <p className="text-sm text-ink-muted">{trustLabel(score)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </SheetCard>
          )}
          {details?.creation_review && <p>Ficha legada · confira a origem dos totais com a narração.</p>}
          {choices.hunt.type && <SheetCard title="Método de caça" framed={altar} isPrivate>
            <p>{method?.name ?? "Recém-Abraçado sem método"}</p>
            {method && <GuideReference id={method.id} />}
            <dl className={altar ? "altar-hunt divide-y divide-border/40" : undefined}>
              {Object.entries(bonus.fields).map(([id, title]) => (
                <Row key={id} label={title} value={choices.hunt.answers[id]} />
              ))}
            </dl>
          </SheetCard>}
        </TabsContent>

        {/* Atributos */}
        <TabsContent value="atributos" data-sheet-tab="atributos" className="mt-6 grid gap-6 md:grid-cols-3">
          <div className="col-span-full"><PrivateBadge /></div>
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
          <div className="col-span-full"><PrivateBadge /></div>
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
                      {spec.label} · {origins[(spec.origin ?? "legacy") as Specialty["origin"]]}
                      {spec.origin === "predator" && granted && " · +1 ponto"}
                    </Badge>
                  </li>
                ))}
              </ul>
            </SheetCard>
          ) : null}
        </TabsContent>

        {/* Disciplinas */}
        <TabsContent value="disciplinas" data-sheet-tab="disciplinas" className="mt-6">
          <div className="col-span-full"><PrivateBadge /></div>
          <DisciplineCollection character={character} disciplines={disciplines} powers={powers} />
          {data.powers === null && <p role="status">Não foi possível consultar os poderes da narração.</p>}
          {ritual && <div>Ritual · {ritual.name}<GuideReference id={ritual.id} /></div>}
          {ceremony && <div>Cerimônia · {ceremony.name}<GuideReference id={ceremony.id} /></div>}
        </TabsContent>

        {/* Vantagens e defeitos */}
        <TabsContent value="vantagens" data-sheet-tab="vantagens" className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="col-span-full"><PrivateBadge /></div>
          {[
            { title: "Vantagens", icon: ShieldCheck, rows: merits, budget: data.budget?.merits, traits: meritRows, empty: "Nenhuma vantagem.", lineageFlaw: false },
            { title: "Defeitos", icon: ShieldAlert, rows: flaws, budget: data.budget?.flaws, traits: flawRows, empty: "Nenhum defeito.",
              lineageFlaw: character.lineage === "caitiff" && !flawRows.some(f => f.custom_label === "Suspeito") },
          ].map(({title, icon, rows, budget, traits, empty, lineageFlaw}) => (
            <SheetCard key={title} framed={altar} icon={icon} title={title} summary={
              <p className="text-sm text-ink-muted">
                Base {rows.filter(r => r.source === "base_budget").reduce((sum,r) => sum+r.dots,0)}{budget != null && "/" + budget}
                {" · "}Predador +{traits.reduce((sum,r) => sum+r.predatorDots,0)}
                {" · "}XP +{rows.filter(r => r.source === "xp").reduce((sum,r) => sum+r.dots,0)}
              </p>
            }>
              {lineageFlaw && (
                <div className="border-b border-border/40 py-2.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2"><strong>Suspeito</strong><DotRating value={1} max={5} /></div>
                  <p>{details?.suspect_sect || "Seita não informada"} · 1 ponto de linhagem, fora do orçamento</p>
                  <AdvantageReference name="Suspeito" />
                </div>
              )}
              {!traits.length && !lineageFlaw && <p className="text-sm text-ink-muted">{empty}</p>}
              <ul className="divide-y divide-border/40 text-left [overflow-wrap:break-word]">
                {traits.map(row => (
                  <li key={row.id} className="py-2.5 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <strong className="min-w-0 flex-[1_1_12rem]">{advantageName(row.custom_label ?? "Personalizado")}{row.original_label && row.original_label !== row.custom_label && " · " + row.original_label}</strong>
                      <DotRating value={row.dots} max={Math.max(5, row.dots)} />
                    </div>
                    {row.xpDots > 0 && <p className="text-ink-muted">XP +{row.xpDots}</p>}
                    {row.predatorDots > 0 && (
                      <p className="text-ink-muted">
                        Inclui +{row.predatorDots} do predador
                        {predatorDetails.get(advantageName(row.custom_label ?? "")) &&
                          " · " + predatorDetails.get(advantageName(row.custom_label ?? ""))}
                      </p>
                    )}
                    {row.custom_label && <AdvantageReference name={row.custom_label} />}
                  </li>
                ))}
              </ul>
            </SheetCard>
          ))}
        </TabsContent>

        {/* Condição */}
        <TabsContent value="condicao" data-sheet-tab="condicao" className="mt-6 space-y-6">
          <div className="col-span-full"><PrivateBadge /></div>
          {tracks ? (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <Stat icon={altar ? Heart : undefined} label="Humanidade" value={tracks.humanity}>
                  {bonus.humanity !== 0 && <p>{data.tracks?.humanity} de base · {bonus.humanity > 0 ? "+" : ""}{bonus.humanity} do predador</p>}
                  <DotRating value={tracks.humanity} max={10} className="flex-wrap gap-0.5" />
                </Stat>
                <Stat icon={altar ? Flame : undefined} label="Fome" value={tracks.hunger}>
                  <DotRating value={tracks.hunger} tone="crimson" />
                </Stat>
                <Stat icon={altar ? Droplet : undefined} label="Potência de Sangue" value={tracks.blood_potency} />
                {bonus.potency > 0 && <p>{data.tracks?.blood_potency} de base + 1 do predador</p>}
              </div>
              <SheetCard title="Efeitos do sangue" framed={altar} isPrivate>
                <dl className="divide-y divide-border/40">
                  <Row label="Ressonância" value={details?.resonance} />
                  {bloodEffects(tracks.blood_potency).map(([label,value]) =>
                    <Row key={label} label={label} value={value} />)}
                </dl>
              </SheetCard>
              <div className="grid gap-6 md:grid-cols-2">
                <Card className={altar ? "silver-frame" : undefined}>
                  <CardContent>
                    {altar && <Activity aria-hidden size={17} className="float-left mr-2 text-ink-muted" />}
                    <TrackMeter showDamage label="Saúde" max={tracks.health_max} superficial={tracks.health_superficial} aggravated={tracks.health_aggravated} />
                  </CardContent>
                </Card>
                <Card className={altar ? "silver-frame" : undefined}>
                  <CardContent>
                    {altar && <Activity aria-hidden size={17} className="float-left mr-2 text-ink-muted" />}
                    <TrackMeter
                      showDamage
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
          <SheetCard framed={altar} icon={Fingerprint} title="Convicções e Pilares" isPrivate>
            {convictions.length === 0 ? (
              <p className="text-sm text-ink-muted">Nenhuma convicção registrada.</p>
            ) : (
              <ul className="space-y-4">
                {convictions.map(c => (
                  <li key={c.id} className="border-l border-ornament-gold/40 pl-4">
                    <p className="font-display text-xl text-foreground">{c.label}</p>
                    {touchstones.filter(t => t.conviction_id === c.id).map(t => <Pillar key={t.id} item={t} />)}
                  </li>
                ))}
              </ul>
            )}
            {touchstones.filter(t => !convictions.some(c => c.id === t.conviction_id)).map(t => <Pillar key={t.id} item={t} />)}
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
                      <div className="text-pretty text-[0.95rem] leading-relaxed text-foreground/90"><StoryText value={field.value ?? ""} dropCap={field.dropCap} /></div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </Card>
          )}
        </TabsContent>

        {/* Evolução */}
        <TabsContent value="evolucao" data-sheet-tab="evolucao" className="mt-6">
          <div className="col-span-full"><PrivateBadge /></div>
          <SheetCard framed={altar} icon={TrendingUp} title="Experiência" action={<span className="text-xs text-ink-muted">Ruleset {character.ruleset_version}</span>}>
            <XpLedger showUnit={altar} entries={xpEntries ?? []} />
          </SheetCard>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Pillar({ item }: { item: CharacterSheetData["touchstones"][number] }) {
  return (
    <div className="mt-2 space-y-1 whitespace-pre-wrap break-words text-sm text-ink-muted">
      <p>Pilar · {item.name} {item.is_private && <PrivateBadge />}</p>
      {item.bond && <p>Vínculo · {item.bond}</p>}
      {item.meaning && <p>Significado · {item.meaning}</p>}
      {item.status && <p>Situação · {item.status}</p>}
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

function DisciplineCollection({ character, disciplines, powers }: Pick<CharacterSheetData, "character" | "disciplines" | "powers">) {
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
              <GuideReference id={id} />
              {discipline && (
                <div className="flex items-center justify-between gap-3">
                  <span>Nível {discipline.value}</span>
                  <DotRating value={discipline.value} />
                </div>
              )}
              {character.lineage === "caitiff" && discipline && discipline.value < 5 && (
                <p className="mt-2 text-sm text-ink-muted">
                  Nível {discipline.value + 1} · {calculateXpCost("discipline", {
                    newLevel: discipline.value + 1, disciplineSource: "caitiff",
                  })} XP
                </p>
              )}
              {discipline?.notes && <p className="mt-3 whitespace-pre-wrap text-ink-muted">{discipline.notes}</p>}
              {records.map(power => {
                const reference = power.reference_powers;
                const name = power.custom_name ?? reference?.name;
                const known = name && catalog.find(p => p.discipline === power.discipline_id &&
                  [p.name, p.alias, guideEntry(p.id)?.previous].includes(name));
                const level = power.custom_level ?? reference?.level;
                const summary = power.custom_summary ?? reference?.summary;
                return (
                  <div key={power.id} className="power-record">
                    <div className="flex justify-between gap-3">
                      <span className="font-medium">{(known && known.name) || name || "Poder registrado"}</span>
                      {level != null && <small className="shrink-0">Nível {level}</small>}
                    </div>
                    {known && <GuideReference id={known.id} />}
                    {summary && (!known || (power.custom_summary && summary !== bookReference(known.source))) &&
                      <p className="mt-2 whitespace-pre-wrap text-ink-muted">{summary}</p>}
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
  wide,
  summary,
}: {
  wide?: boolean;
  summary?: ReactNode;
  title: string;
  children: ReactNode;
  icon?: typeof UserRound;
  framed?: boolean;
  isPrivate?: boolean;
  action?: ReactNode;
}) {
  return (
    <Card className={["min-w-0", framed && "silver-frame", wide && "col-span-full"].filter(Boolean).join(" ")}>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <CardTitle className="flex flex-wrap items-center gap-2.5 text-xl font-normal">
          {framed && Icon && <Icon size={17} aria-hidden />}
          {title}
          {isPrivate ? <PrivateBadge /> : null}
        </CardTitle>
        {action}
        {summary}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Row({ label, value, formatted }: { formatted?: boolean; label: string; value?: string | null }) {
  const stack = (value?.length ?? 0) > 18 || ["Nacionalidade", "Ocupação mortal", "Traços distintivos", "Ambição", "Desejo", "Senhor(a)", "Nome real", "Princípios da crônica", "Perdição"].includes(label);
  return (
    <div className={stack ? "sheet-long grid gap-1 py-3 text-left" : "grid gap-1 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] sm:gap-3"}>
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className={value ? "min-w-0 whitespace-pre-wrap break-words text-foreground" : "text-ink-muted/70"}>{formatted && value ? <StoryText value={value} /> : value || "—"}</dd>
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
