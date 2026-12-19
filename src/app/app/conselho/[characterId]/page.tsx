import {Trust} from "../trust";
import { CourtStatusPanel, type CourtHistory } from "../court-status-panel";
import {queryNight} from "@/lib/night-server";
import type {TrustData} from "@/lib/night";
import {Unavailable} from "@/components/vermillion/night-shell";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CharacterSheet } from "@/components/vermillion/character-sheet";
import { ReviewActionsPanel } from "@/components/vermillion/review-actions-panel";
import { GrantPowerForm } from "@/components/vermillion/grant-power-form";
import { StaffArchivePanel } from "@/components/vermillion/staff-archive-panel";
import { CharacterNotesPanel } from "@/components/vermillion/character-notes-panel";
import { requireCouncilStaff, getCharacterForReview, getReviewHistory, getCharacterNotes } from "@/lib/council";
import {
  getCharacterDetails, getSheetProgress,
  getCharacterAttributes,
  getCharacterSkills,
  getCharacterDisciplines,
  getCharacterAdvantages,
  getCharacterHumanity,
} from "@/lib/wizard";
import { getCharacterPortraitSignedUrl } from "@/lib/portrait";

export default async function ConselhoReviewPage({
  params,
}: {
  params: Promise<{ characterId: string }>;
}) {
  const { characterId } = await params;
  const { supabase, chronicle, role } = await requireCouncilStaff();

  const { character, ownerUsername, clanName } = await getCharacterForReview(supabase, characterId);
  if (character.chronicle_id !== chronicle.id) notFound();
  const [details, attributes, { skills, specializations }, disciplines, { merits, flaws }, { convictions, touchstones, tracks }, reviewEvents, portraitUrl, notes, court, progress] =
    await Promise.all([
      getCharacterDetails(supabase, characterId),
      getCharacterAttributes(supabase, characterId),
      getCharacterSkills(supabase, characterId),
      getCharacterDisciplines(supabase, characterId),
      getCharacterAdvantages(supabase, characterId),
      getCharacterHumanity(supabase, characterId),
      getReviewHistory(supabase, characterId),
      getCharacterPortraitSignedUrl(supabase, characterId),
      getCharacterNotes(supabase, characterId),
      queryNight<CourtHistory>("court_status", "history", { pc: characterId }),
      getSheetProgress(supabase, characterId),
    ]);

  const trust=role==="admin"?await queryNight<TrustData>("bonds","admin",{pc:characterId}):null;
  return (
    <div>
      <Link href="/app/conselho" className="text-xs text-ink-muted hover:text-foreground">
        ← Visão Geral
      </Link>
      <p className="mt-2 text-xs text-ink-muted">Enviado por {ownerUsername}</p>

      {court ? <CourtStatusPanel key={characterId} pc={characterId} data={court} /> : <p>Status indisponível no momento.</p>}
      {role==="admin"&&(trust?<Trust data={trust} pc={characterId}/>:<Unavailable/>)}
      <div className="mt-6 grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_300px]">
        <CharacterSheet
          data={{
            ...progress,
            character,
            clanName,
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

        <div className="space-y-6">
          <ReviewActionsPanel characterId={character.id} status={character.status} history={reviewEvents} />
          <GrantPowerForm characterId={character.id} disabled={!["submitted", "changes_requested"].includes(character.status)} />
          <StaffArchivePanel characterId={character.id} status={character.status} />
        </div>
      </div>

      <div className="mt-10">
        <CharacterNotesPanel chronicleId={chronicle.id} characterId={character.id} notes={notes} />
      </div>
    </div>
  );
}
