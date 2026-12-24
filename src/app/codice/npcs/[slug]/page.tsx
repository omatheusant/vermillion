import { published } from "@/lib/codex-images-server";
import { illustrated, managed } from "@/lib/codex-images";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import Image from "next/image";
import { Cinzel } from "next/font/google";
import { ChevronLeft } from "lucide-react";
import { AltarAtmosphere } from "@/components/vermillion/altar-atmosphere";
import { getPublishedNpcBySlug } from "@/lib/npcs";
import { NPC_GROUPS } from "@/lib/npc-groups";

import "../../condenados/[slug]/profile.css";
import "./npc.css";

const cinzel = Cinzel({ subsets: ["latin"], variable: "--portrait-initial" });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const npc = await getPublishedNpcBySlug(slug);
  if (!npc) return { title: "NPC não encontrado" };
  return { title: npc.name, description: npc.role ?? `Um NPC da crônica Vermillion.` };
}

/**
 * Verbete público do NPC: dados básicos, imagens e uma descrição curta
 * sem spoilers. Segredos dos NPCs não moram neste site.
 */
export default async function NpcPublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "sylas-crane") permanentRedirect("/codice/npcs/viktor-volkov");
  const [record, resolve] = await Promise.all([getPublishedNpcBySlug(slug), published("npcs")]);
  if (!record) notFound();
  const npc = illustrated(record, resolve);

  const facts = [
    ["Grupo", NPC_GROUPS[npc.group].label],
    ["Clã", npc.clanName],
    ["Domínio", npc.domain],
  ].filter((f): f is [string, string] => !!f[1]);

  const portrait = npc.portraitUrl ?? npc.vampirePortraitUrl;
  const alternate = npc.portraitUrl && npc.vampirePortraitUrl;

  return (
    <GothicShell>
      <AltarAtmosphere />
      <article className={`public-dossier npc-dossier ${cinzel.variable}`}>
        <Link href="/codice/npcs"><ChevronLeft size={17} aria-hidden /> Voltar aos NPCs</Link>

        <div className="public-dossier-grid">
          <div className="npc-collection">
            <div className="public-frame">
              <div
                className="public-portrait"
                tabIndex={alternate ? 0 : undefined}
                aria-label={alternate ? `Retrato de ${npc.name}. Passe o mouse ou toque para ver a face vampírica.` : undefined}
              >
                {portrait ? (
                  <Image src={portrait} unoptimized={managed(portrait)} alt={`Retrato de ${npc.name}`} fill quality={85} sizes="(max-width: 1050px) 100vw, 45vw" loading="eager" />
                ) : (
                  <span aria-hidden>{npc.name.charAt(0)}</span>
                )}
                {alternate && (
                  <Image className="npc-alternate" src={alternate} unoptimized={managed(alternate)} alt={`Face vampírica de ${npc.name}`} fill quality={85} sizes="(max-width: 1050px) 100vw, 45vw" />
                )}
                <div className="portrait-light" aria-hidden />
              </div>
              <span className="frame-spark" aria-hidden />
              <span className="frame-spark" aria-hidden />
            </div>
            {npc.galleryUrls.length > 0 && (
              <ul className="mt-5 grid grid-cols-3 gap-2">
                {npc.galleryUrls.map((url, i) => (
                  <li key={url}>
                    <a href={url} target="_blank" rel="noreferrer" aria-label={`Abrir imagem ${i + 2} de ${npc.name}`}>
                      <Image src={url} unoptimized={managed(url)} alt="" width={160} height={160} quality={85} />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="public-details">
            <p className="public-label">NPC</p>
            <h1>{npc.name}</h1>
            {npc.role && <p className="npc-office">{npc.role}</p>}

            <dl className="public-clan">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>

            {npc.quote?.trim() && (
              <blockquote><span aria-hidden>“</span>{npc.quote}<span aria-hidden>”</span></blockquote>
            )}

            {npc.summary?.trim() && (
              <section className="npc-about">
                <h2 className="public-label">Sobre</h2>
                <p>{npc.summary}</p>
              </section>
            )}
          </div>
        </div>
      </article>
    </GothicShell>
  );
}
