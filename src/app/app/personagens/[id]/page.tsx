import type { Bonds } from "@/lib/night";
import { ProfileEditor } from "@/components/vermillion/profile-editor";
import { AltarAtmosphere } from "@/components/vermillion/altar-atmosphere";
import { Cinzel } from "next/font/google";
import { ArrowLeft } from "lucide-react";
import { StatusBadge } from "@/components/vermillion/status-badge";
import "./altar.css";
import { notFound } from "next/navigation";
import { APP_NAV } from "@/lib/site-nav";
import Link from "next/link";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { AccountActions } from "@/components/vermillion/auth/account-actions";
import { CharacterSheet } from "@/components/vermillion/character-sheet";
import { PublishPanel } from "@/components/vermillion/publish-panel";
import { requireUser } from "@/lib/characters";
import { queryNight } from "@/lib/night-server";
import {
  getCharacterDetails, getSheetProgress, creationSettings,
  getCharacterAttributes,
  getCharacterSkills,
  getCharacterDisciplines,
  getCharacterAdvantages,
  getCharacterHumanity,
} from "@/lib/wizard";
import { getCharacterPortraitSignedUrl } from "@/lib/portrait";

const cinzel = Cinzel({ subsets: ["latin"], variable: "--altar-name" });

export default async function FichaVivaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, user } = await requireUser();

  const { data: character } = await supabase.from("characters").select("*").eq("id", id).maybeSingle();
  if (!character) notFound();

  const isOwner = character.owner_id === user.id;
  if (!isOwner && !(await supabase.rpc("is_character_owner_or_staff", { p_character_id: id })).data) notFound();

  const [settings, details, attributes, { skills, specializations }, disciplines, { merits, flaws }, { convictions, touchstones, tracks }, progress, clan, portraitUrl, courtScore, bonds] =
    await Promise.all([
      creationSettings(supabase, character.chronicle_id),
      getCharacterDetails(supabase, id),
      getCharacterAttributes(supabase, id),
      getCharacterSkills(supabase, id),
      getCharacterDisciplines(supabase, id),
      getCharacterAdvantages(supabase, id),
      getCharacterHumanity(supabase, id),
      getSheetProgress(supabase, id),
      character.clan_id
        ? supabase.from("reference_clans").select("name,bane_summary,disciplines").eq("id", character.clan_id).maybeSingle().then(r => r.data)
        : Promise.resolve(null),
      getCharacterPortraitSignedUrl(supabase, id),
      queryNight<number>("court_status", "read", { pc: id }),
      isOwner && character.status !== "archived" ? queryNight<Bonds>("bonds", "list", { pc: id }) : null,
    ]);

  const sheet = (
    <CharacterSheet
      altar
      data={{
        character,
        clanName: clan?.name ?? null,
        clanDisciplines: clan?.disciplines, bane: clan?.bane_summary,
        portraitUrl,
        courtScore,
        npcLinks: bonds?.npcs,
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
        ...progress,
        chronicleName: settings.chronicleName,
        tenets: settings.tenets,
        referenceDate: settings.reference,
      }}
    />
  );

  return (
    <GothicShell dashboard navItems={APP_NAV} homeHref="/app" actions={<AccountActions />}>
      <div className={`character-altar ${cinzel.variable}`}>
        <AltarAtmosphere />
        <div className="altar-meta">
          <Link href="/app" className="inline-flex items-center gap-2">
            <ArrowLeft size={15} aria-hidden /> Voltar ao início
          </Link>
          <StatusBadge status={character.status} />
        </div>
        {isOwner && character.edit_window && (
          <Link className="block py-4 text-center underline" href={`/app/personagens/${id}/editar/1`}>Edição liberada · Editar ficha</Link>
        )}
        {sheet}
        {isOwner && character.edit_window && details && ["published","approved"].includes(character.status) &&
          <ProfileEditor id={id} version={character.version} occupation={details.occupation ?? ""} story={details.public_story ?? ""} />}
        {isOwner ? (
          <div className="altar-actions">
            <PublishPanel version={character.version}
              characterId={character.id}
              status={character.status}
              visibility={character.visibility}
              slug={character.slug}
              publicShareToken={character.public_share_token}
              creationStep={character.creation_step}
            />
          </div>
        ) : null}
      </div>
    </GothicShell>
  );
}
