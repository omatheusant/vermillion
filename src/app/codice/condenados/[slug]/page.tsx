import { StoryText } from "@/components/vermillion/story-text";
import { published } from "@/lib/codex-images-server";
import { PublicDiary } from "./public-diary";
import { createClient } from "@/lib/supabase/server";
import { Bodoni_Moda } from "next/font/google";
import { ChevronLeft, ChevronRight, Droplet } from "lucide-react";
import { AltarAtmosphere } from "@/components/vermillion/altar-atmosphere";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { OrnateFrame } from "@/components/vermillion/ornate-frame";
import { SECT_LABELS, LINEAGE_LABELS, DISCIPLINE_LABELS } from "@/lib/v5-labels";
import { getPublicCharacterBySlug } from "@/lib/public-gallery";

import "./profile.css";

const initials = Bodoni_Moda({ subsets: ["latin"], style: "normal", variable: "--portrait-initial" });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublicCharacterBySlug(slug);
  if (!result) return { title: "Personagem não encontrado" };

  const { character } = result;
  return {
    title: character.name,
    description: character.concept ?? "Um personagem da crônica Vermillion.",
    openGraph: {
      title: `${character.name} — Vermillion`,
      description: character.concept ?? "Um personagem da crônica Vermillion.",
    },
  };
}

export default async function PersonagemPublicoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getPublicCharacterBySlug(slug);
  if (!result) notFound();

  const { character, clan, owner } = result;
  const resolve = await published("condenados");
  const portraitUrl = resolve(character.id!, "portrait", result.portraitUrl);
  const { data: shared } = character.id ? await (await createClient()).rpc("vm_journal_visibility", { op: "public", p: { pc: character.id } }) : { data: false };
  const lineageLabel = character.lineage === "clan" ? (clan?.name ?? character.clan_id) : LINEAGE_LABELS[character.lineage];

  const fields: [string, string | null | undefined][] = [
    ["Nome social", character.social_name],
    ["Idade aparente", character.apparent_age ? `${character.apparent_age} anos` : null],
    ["Nacionalidade", character.nationality],
    ["Ocupação mortal", character.occupation],
    ["Ambição", character.ambition],
    ["Desejo", character.desire],
  ];
  const longFields: [string, string | null | undefined][] = [
    ["Aparência", character.appearance],
    ["Personalidade", character.personality],
    ["História pública", character.public_story],
  ];

  return (
    <GothicShell>
      <AltarAtmosphere />
      <article className={`public-dossier ${initials.variable}`}>
        <Link href="/codice/condenados" className="dossier-back">
          <ChevronLeft aria-hidden="true" size={18} />Voltar para Os Condenados
        </Link>

        <div className="public-dossier-grid">
          <div className="public-frame">
            <div className="public-portrait">
              {portraitUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- URL assinada temporária, sem recompressão
                <img src={portraitUrl} alt={`Retrato de ${character.name}`} />
              ) : (
                <span aria-hidden="true">{character.name.charAt(0)}</span>
              )}
              <div className="portrait-light" aria-hidden="true" />
              <OrnateFrame size="md" className="public-corners" />
            </div>
            <span className="frame-spark" aria-hidden="true" />
            <span className="frame-spark" aria-hidden="true" />
          </div>

          <div className="public-details">
            <header>
              {lineageLabel && <p className="public-label">{lineageLabel}{character.sect && " | " + SECT_LABELS[character.sect]}</p>}
              <h1>{character.name}</h1>
              {owner?.username && (
                <Link href={`/u/${owner.username}`} className="public-author">por @{owner.username}</Link>
              )}
              {shared === true && character.id && <PublicDiary key={character.id} pc={character.id} />}
              {character.concept && <p className="public-concept">{character.concept}</p>}
            </header>

            {[fields, longFields].map((group, index) => group.some(([, value]) => value) && (
              <dl key={index} className={index === 0 ? "public-facts" : "public-description"}>
                {group.map(([label, value]) => value && (
                  <div key={label}>
                    <dt className="public-label">{label}</dt>
                    <dd>{index === 1 ? <StoryText value={value} /> : value}</dd>
                  </div>
                ))}
              </dl>
            ))}

            {clan && (
              <aside className="public-clan">
                <OrnateFrame size="sm" className="public-corners" />
                <div>
                  <h2>{clan.name}</h2>
                  <Link href={`/codice#${character.clan_id}`}>
                    Ler no Códice <ChevronRight aria-hidden="true" size={20} />
                  </Link>
                </div>
                {clan.disciplines?.length ? (
                  <p className="public-disciplines">
                    <span><Droplet aria-hidden="true" size={16} />Disciplinas</span>
                    {clan.disciplines.map((d) => DISCIPLINE_LABELS[d] ?? d).join(", ")}
                  </p>
                ) : null}
                {clan.bane_summary && <p>{clan.bane_summary}</p>}
              </aside>
            )}
          </div>
        </div>
      </article>
    </GothicShell>
  );
}
