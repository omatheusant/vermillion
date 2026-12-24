import { SheetHistory } from "@/components/vermillion/sheet-history";
import { SheetEditControl } from "@/components/vermillion/sheet-edit-control";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CharacterSheet } from "@/components/vermillion/character-sheet";
import { ReviewActionsPanel } from "@/components/vermillion/review-actions-panel";
import { GrantPowerForm } from "@/components/vermillion/grant-power-form";
import { StaffArchivePanel } from "@/components/vermillion/staff-archive-panel";
import { requireCouncilStaff, getCharacterForReview, getReviewHistory } from "@/lib/council";
import {
  getCharacterDetails, getSheetProgress, creationSettings,
  getCharacterAttributes,
  getCharacterSkills,
  getCharacterDisciplines,
  getCharacterAdvantages,
  getCharacterHumanity,
} from "@/lib/wizard";
import { getCharacterPortraitSignedUrl } from "@/lib/portrait";

export default async function ConselhoReviewPage({
  params, searchParams,
}: {
  searchParams: Promise<{ antes?: string }>;
  params: Promise<{ characterId: string }>;
}) {
  const { characterId } = await params;
  const before = Number((await searchParams).antes);
  const { supabase, chronicle, role } = await requireCouncilStaff();

  const { character, ownerUsername, clanName, clanDisciplines, bane } = await getCharacterForReview(supabase, characterId);
  if (character.chronicle_id !== chronicle.id) notFound();
  const [settings, details, attributes, { skills, specializations }, disciplines, { merits, flaws }, { convictions, touchstones, tracks }, reviewEvents, portraitUrl, progress] =
    await Promise.all([
      creationSettings(supabase, character.chronicle_id),
      getCharacterDetails(supabase, characterId),
      getCharacterAttributes(supabase, characterId),
      getCharacterSkills(supabase, characterId),
      getCharacterDisciplines(supabase, characterId),
      getCharacterAdvantages(supabase, characterId),
      getCharacterHumanity(supabase, characterId),
      getReviewHistory(supabase, characterId),
      getCharacterPortraitSignedUrl(supabase, characterId),
      getSheetProgress(supabase, characterId),
    ]);

  return (
    <div>
      <Link href="/app/conselho" className="text-xs text-ink-muted hover:text-foreground">
        ← Visão Geral
      </Link>
      <p className="mt-2 text-xs text-ink-muted">Enviado por {ownerUsername}</p>

      <div className="mt-6 grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_300px]">
        <CharacterSheet
          data={{
            ...progress,
            chronicleName: settings.chronicleName,
            tenets: settings.tenets,
            referenceDate: settings.reference,
            character,
            clanDisciplines, bane,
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
          {role === "admin" && !["draft", "archived"].includes(character.status) && (
            <SheetEditControl id={character.id} version={character.version} open={!!character.edit_window} />
          )}
          <ReviewActionsPanel admin={role === "admin"} characterId={character.id} status={character.status} history={reviewEvents} />
          <GrantPowerForm characterId={character.id} disabled={!["submitted", "changes_requested"].includes(character.status)} />
          <StaffArchivePanel characterId={character.id} status={character.status} />
        </div>
      </div>
      {role === "admin" && <SheetHistory id={character.id} before={Number.isSafeInteger(before) && before > 0 ? before : undefined} />}
    </div>
  );
}
