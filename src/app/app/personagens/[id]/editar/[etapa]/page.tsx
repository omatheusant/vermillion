import { redirect } from "next/navigation";
import { readCreation } from "@/domain/v5/creation";
import { clanDisciplines } from "@/lib/wizard";
import { huntEffects } from "@/domain/v5/predators";
import { creationSettings, specialtyRows, traitPoints } from "@/lib/wizard";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { AccountActions } from "@/components/vermillion/auth/account-actions";
import { WizardStepIdentity } from "@/components/vermillion/wizard-step-identity";
import { WizardStepLineage } from "@/components/vermillion/wizard-step-lineage";
import { publicPortraits } from "@/lib/clan-portraits";
import { published } from "@/lib/codex-images-server";
import { WizardStepAttributes } from "@/components/vermillion/wizard-step-attributes";
import { WizardStepSkills } from "@/components/vermillion/wizard-step-skills";
import { WizardStepDisciplines } from "@/components/vermillion/wizard-step-disciplines";
import { WizardStepAdvantages } from "@/components/vermillion/wizard-step-advantages";
import { WizardStepHumanity } from "@/components/vermillion/wizard-step-humanity";
import { WizardStepStory } from "@/components/vermillion/wizard-step-story";
import { WizardStepReview } from "@/components/vermillion/wizard-step-review";
import {
  getOwnedCharacterOrNotFound,
  getCharacterDetails, getSheetProgress,
  getClanCatalog,
  getCharacterDisciplines,
  getCharacterAttributes,
  getCharacterSkills,
  getPowersForDisciplines,
  getAdvantageCatalog,
  advantageContext,
  getCharacterAdvantages,
  getCharacterHumanity,
  getSubmissionIssues,
} from "@/lib/wizard";
import type { LineageChoice } from "@/components/vermillion/clan-selector";
import type { Sect } from "@/lib/wizard-actions";
import { ATTRIBUTE_IDS, SKILL_IDS, DISCIPLINE_IDS, type AttributeId, type SkillId, type DisciplineId } from "@/domain/v5";
import { getCharacterPortraitSignedUrl } from "@/lib/portrait";

const NAV_ITEMS = [{ label: "Meu Grimório", href: "/app/personagens" }];

export default async function EditarPersonagemPage({
  params,
}: {
  params: Promise<{ id: string; etapa: string }>;
}) {
  const { id, etapa } = await params;
  const step = Number(etapa);

  const { supabase, character } = await getOwnedCharacterOrNotFound(id);
  if (character.status !== "draft" && !character.edit_window) redirect(`/app/personagens/${id}`);
  const details = await getCharacterDetails(supabase, id);
  const choices = readCreation(details?.creation_choices);
  if (character.lineage === "thin_blood" && choices.hunt.type) {
    choices.saved[choices.hunt.type] = choices.hunt;
    choices.hunt = { type:"", specialty:"", discipline:"", answers:{} };
    choices.powers = [];
    choices.ritual = choices.ceremony = "";
  }
  const settings = await creationSettings(supabase, character.chronicle_id);
  const bonus = huntEffects(choices.hunt,character.clan_id,1,character.lineage === "thin_blood");
  let stepContent;

  if (step === 1) {
    stepContent = (
      <WizardStepIdentity
        characterId={id}
        initialVersion={character.version}
        initial={{
          name: character.name ?? "",
          socialName: details?.social_name ?? "",
          realName: details?.real_name ?? "",
          apparentAge: details?.apparent_age?.toString() ?? "",
          nationality: details?.nationality ?? "",
          occupation: details?.occupation ?? "",
          concept: details?.concept ?? "",
          ambition: details?.ambition ?? "",
          desire: details?.desire ?? "",
        }}
      />
    );
  } else if (step === 2) {
    const [clans, disciplines, portraits, resolveImage] = await Promise.all([
      getClanCatalog(supabase),
      getCharacterDisciplines(supabase, id),
      publicPortraits(),
      published("clas"),
    ]);

    function lineagePortrait(lineage: "caitiff" | "thin_blood") {
      return resolveImage(lineage, "portrait", portraits.get(lineage) ?? null) ?? undefined;
    }

    const lineage: LineageChoice | null =
      character.lineage === "clan" && character.clan_id
        ? { lineage: "clan", clanId: character.clan_id }
        : character.lineage === "caitiff"
          ? { lineage: "caitiff" }
          : character.lineage === "thin_blood"
            ? { lineage: "thin_blood" }
            : null;

    stepContent = (
      <WizardStepLineage
        characterId={id}
        initialVersion={character.version}
        specialPortraits={{ caitiff: lineagePortrait("caitiff"), thin_blood: lineagePortrait("thin_blood") }}
        clans={clans.filter(c => c.id === character.clan_id || !settings.enabled || settings.enabled.includes(c.id))
          .map(clan => ({ ...clan, portraitUrl: portraits.get(clan.id) }))}
        settings={settings}
        savedIds={disciplines.filter(d => d.source !== "out_of_clan").map(d => d.discipline_id)}
        initial={{
          lineage,
          publicClanId: details?.public_clan_id ?? null,
          suspectSect: details?.suspect_sect ?? "",
          sireName: details?.sire_name ?? "",
          embraceDate: details?.embrace_date ?? "",
          birth: details?.birth_date ?? "",
          declared: details?.embrace_age?.toString() ?? "",
          sect: (character.sect as Sect | null) ?? null,
        }}
      />
    );
  } else if (step === 3) {
    const attributeRows = await getCharacterAttributes(supabase, id);
    const initial = Object.fromEntries(
      ATTRIBUTE_IDS.map((attributeId) => [
        attributeId,
        attributeRows.find((a) => a.attribute_id === attributeId)?.value ?? 1,
      ]),
    ) as Record<AttributeId, number>;

    stepContent = <WizardStepAttributes characterId={id} initialVersion={character.version} initial={initial} />;
  } else if (step === 4) {
    const { skills, specializations } = await getCharacterSkills(supabase, id);
    const { data: ledger } = await supabase.from("xp_ledger").select("delta,applied_at").eq("character_id",id).throwOnError();
    const initial = Object.fromEntries(
      SKILL_IDS.map((skillId) => [skillId, skills.find((s) => s.skill_id === skillId)?.value ?? 0]),
    ) as Record<SkillId, number>;

    stepContent = (
      <WizardStepSkills
        characterId={id}
        initialVersion={character.version}
        initialPreset={(character.skill_preset as "generalist" | "balanced" | "specialist") ?? "generalist"}
        initial={initial}
        initialSpecializations={specialtyRows(specializations)}
        bonus={bonus.specialty}
        xp={ledger.filter(row => row.applied_at || row.delta < 0).reduce((sum,row) => sum+row.delta,0)}
      />
    );
  } else if (step === 5) {
    const disciplineRows = await getCharacterDisciplines(supabase, id);
    const powers = await getPowersForDisciplines(supabase, [...DISCIPLINE_IDS]);

    const clanDisciplineIds = await clanDisciplines(supabase,character.clan_id);
    const { tracks } = await getCharacterHumanity(supabase,id);
    const { merits } = await getCharacterAdvantages(supabase,id);
    const thinBloodRow = disciplineRows.find((d) => d.discipline_id === "thin_blood_alchemy");
    const initialPicks = disciplineRows
      .filter(d => d.discipline_id !== "thin_blood_alchemy" && d.source !== "out_of_clan")
      .map((d) => ({ disciplineId: d.discipline_id as DisciplineId, value: d.value }));

    stepContent = (
      <WizardStepDisciplines
        characterId={id}
        initialVersion={character.version}
        lineage={character.lineage}
        clanDisciplineIds={clanDisciplineIds}
        initialChoices={choices}
        clan={character.clan_id}
        traits={traitPoints(merits)}
        needsReview={details?.creation_review ?? false}
        potency={tracks?.blood_potency ?? 1}
        powers={powers.map((p) => ({ ...p, verification_status: p.verification_status }))}
        initialPicks={initialPicks}
        initialAlchemy={{ level: thinBloodRow?.value ?? 0, note: thinBloodRow?.notes ?? "" }}
      />
    );
  } else if (step === 6) {
    const [catalog, { tracks }] = await Promise.all([
      getAdvantageCatalog(supabase), getCharacterHumanity(supabase, id),
    ]);
    const context = await advantageContext(supabase, character, settings, choices, tracks?.blood_potency ?? 1);
    const { merits, flaws } = await getCharacterAdvantages(supabase, id);

    stepContent = (
      <WizardStepAdvantages
        characterId={id}
        initialVersion={character.version}
        catalog={catalog}
        lineage={character.lineage}
        budget={settings.budget}
        context={context}
        initialMerits={merits.filter(m => m.source === "base_budget").map(m => ({ refId:m.ref_id, customLabel:m.original_label ?? "", dots:m.dots }))}
        initialFlaws={flaws.filter(f => f.source === "base_budget").map(f => ({ refId:f.ref_id, customLabel:f.original_label ?? "", dots:f.dots }))}
      />
    );
  } else if (step === 7) {
    const { convictions, touchstones, tracks } = await getCharacterHumanity(supabase, id);

    stepContent = (
      <WizardStepHumanity
        characterId={id}
        initialVersion={character.version}
        humanity={tracks?.humanity}
        modifier={bonus.humanity}
        initialConvictions={convictions.map((c) => ({ clientId: c.id, label: c.label }))}
        initialTouchstones={touchstones.map((t) => ({
          convictionClientId: t.conviction_id ?? "",
          name: t.name,
          bond: t.bond ?? "",
          meaning: t.meaning ?? "",
          status: t.status ?? "",
          isPrivate: t.is_private,
        }))}
      />
    );
  } else if (step === 8) {
    const portraitUrl = await getCharacterPortraitSignedUrl(supabase, id);
    stepContent = (
      <WizardStepStory
        concealed={character.lineage !== "clan" && !!details?.public_clan_id}
        characterId={id}
        initialVersion={character.version}
        initialPortraitUrl={portraitUrl}
        initial={{
          generation: details?.generation?.toString() ?? "",
          resonance: details?.resonance ?? "",
          features: details?.distinguishing_features ?? "",
          appearance: details?.appearance ?? "",
          personality: details?.personality ?? "",
          publicStory: details?.public_story ?? "",
          humanHistory: details?.human_history ?? "",
          embraceAccount: details?.embrace_account ?? "",
          afterEmbrace: details?.after_embrace ?? "",
          havenNotes: details?.haven_notes ?? "",
          relationships: details?.relationships ?? "",
          possessions: details?.possessions ?? "",
          privateNotes: details?.private_notes ?? "",
        }}
      />
    );
  } else if (step === 9) {
    const result = await getSubmissionIssues(supabase, id);

    const [attributes, { skills, specializations }, disciplines, { merits, flaws }, { convictions, touchstones, tracks }, clanName, portraitUrl, progress] =
      await Promise.all([
        getCharacterAttributes(supabase, id),
        getCharacterSkills(supabase, id),
        getCharacterDisciplines(supabase, id),
        getCharacterAdvantages(supabase, id),
        getCharacterHumanity(supabase, id),
        character.clan_id
          ? supabase.from("reference_clans").select("name,bane_summary,disciplines").eq("id", character.clan_id).maybeSingle().then(r => r.data)
          : Promise.resolve(null),
        getCharacterPortraitSignedUrl(supabase, id),
        getSheetProgress(supabase,id),
      ]);

    stepContent = (
      <WizardStepReview version={character.version}
        characterId={id}
        characterName={character.name}
        initialIssues={result.issues}
        summary={{
          ...progress,
          chronicleName: settings.chronicleName,
          tenets: settings.tenets,
          referenceDate: settings.reference,
          budget:settings.budget,
          character,
          clanName: clanName?.name ?? null,
          clanDisciplines: clanName?.disciplines, bane: clanName?.bane_summary,
          portraitUrl,
          details,
          attributes,
          skills,
          specializations,
          disciplines,
          merits,
          flaws,
          convictions,
          touchstones,
          tracks,
        }}
      />
    );
  } else {
    stepContent = (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <p className="font-badge text-xs uppercase tracking-[0.2em] text-ink-muted">Etapa inválida</p>
        <h1 className="mt-3 font-display text-3xl text-foreground">Esta etapa não existe.</h1>
      </div>
    );
  }

  return (
    <GothicShell navItems={NAV_ITEMS} homeHref="/app" actions={<AccountActions />}>
      <div key={id + "-" + step + "-" + character.version}>{stepContent}</div>
    </GothicShell>
  );
}
