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
import {
  getCharacterDetails,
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

  const [details, attributes, { skills, specializations }, disciplines, { merits, flaws }, { convictions, touchstones, tracks }, xpEntries, clan, portraitUrl, powers] =
    await Promise.all([
      getCharacterDetails(supabase, id),
      getCharacterAttributes(supabase, id),
      getCharacterSkills(supabase, id),
      getCharacterDisciplines(supabase, id),
      getCharacterAdvantages(supabase, id),
      getCharacterHumanity(supabase, id),
      supabase.from("xp_ledger").select("*").eq("character_id", id).order("created_at", { ascending: false }).then((r) => r.data ?? []),
      character.clan_id
        ? supabase.from("reference_clans").select("name").eq("id", character.clan_id).maybeSingle().then((r) => r.data?.name ?? null)
        : Promise.resolve(null),
      getCharacterPortraitSignedUrl(supabase, id),
      supabase.from("character_powers")
        .select("id, discipline_id, custom_name, custom_level, custom_summary, reference_powers(name, level, summary)")
        .eq("character_id", id).order("created_at").then((r) => r.data),
    ]);

  const sheet = (
    <CharacterSheet
      altar
      data={{
        character,
        clanName: clan,
        portraitUrl,
        details,
        attributes,
        skills,
        specializations,
        disciplines,
        powers,
        merits,
        flaws,
        convictions,
        touchstones,
        tracks,
        xpEntries,
      }}
    />
  );

  return (
    <GothicShell dashboard navItems={APP_NAV} homeHref="/app" actions={<AccountActions />}>
      <div className={`character-altar ${cinzel.variable}`}>
        <div className="altar-atmosphere" aria-hidden="true">
          <div className="altar-mist">
            <span className="altar-haze-top" />
            <span className="altar-haze-edge" />
            <span className="altar-haze-left" />
            <span className="altar-haze-right" />
            <span className="altar-haze-base" />
          </div>
        </div>
        <div className="altar-meta">
          <Link href="/app" className="inline-flex items-center gap-2">
            <ArrowLeft size={15} aria-hidden /> Voltar ao início
          </Link>
          <StatusBadge status={character.status} />
        </div>
        {sheet}
        {isOwner ? (
          <div className="altar-actions">
            <PublishPanel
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
