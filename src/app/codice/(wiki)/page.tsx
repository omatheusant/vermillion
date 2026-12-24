import { published } from "@/lib/codex-images-server";
import { Bodoni_Moda } from "next/font/google";
import type { Metadata } from "next";
import { Droplet, Moon, Sparkles } from "lucide-react";
import { AFFILIATION_LABELS, getCodexDossiers, type CodexClan } from "@/lib/codex";
import { DISCIPLINE_LABELS } from "@/lib/v5-labels";
import { FeatureImage } from "@/components/vermillion/feature-image";
import { publicPortraits } from "@/lib/clan-portraits";
import { ClanIndex } from "./clan-index";
import "./clans.css";

const initials = Bodoni_Moda({ subsets: ["latin"], style: "normal", variable: "--clan-initial" });

export const metadata: Metadata = {
  title: "O Códice",
  description: "A wiki de Vermillion. Os clãs da noite londrina de Vermillion, nas palavras dos narradores da crônica.",
};

// Subtítulos editoriais para os registros que ainda não têm epíteto.
const epithets: Record<string, string> = {
  banu_haqim: "Os juízes do sangue",
  brujah: "A chama da revolta",
  gangrel: "Os filhos da natureza",
  hecata: "Os guardiões do além",
  lasombra: "Os senhores das sombras",
  malkavian: "Os oráculos do espelho partido",
  ministry: "Os arautos da tentação",
  nosferatu: "Os guardiões dos segredos",
  ravnos: "Os viajantes da ilusão",
  salubri: "Os herdeiros do terceiro olho",
  toreador: "Os amantes da beleza",
  tremere: "Os feiticeiros do sangue",
  tzimisce: "Os escultores da carne",
  ventrue: "Os herdeiros da coroa",
};

function ClanDossier({ clan, portrait }: { clan: CodexClan; portrait?: string }) {
  const paragraphs = (clan.flavorText ?? "").split(/\n\s*\n/).filter(Boolean);
  const source = [clan.sourceDocument, clan.sourcePage ? `p. ${clan.sourcePage}` : null].filter(Boolean).join(", ");

  return (
    <article id={clan.id} aria-labelledby={`${clan.id}-titulo`} className="clan-entry">
      <div className="clan-portrait">
        <i aria-hidden="true" />
        <FeatureImage
          src={portrait ?? ""}
          ratio="3 / 4"
          monogram={clan.name.charAt(0)}
          frame={false}
          displayWidth={192}
          className="rounded-full border-0"
        />
      </div>
      <header>
        <h2 id={`${clan.id}-titulo`}>{clan.name}</h2>
        <p>{clan.epithet?.trim() || epithets[clan.id]}</p>
      </header>
      <div className="clan-story">
        {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
      </div>
      <dl>
        <div>
          <dt><Droplet aria-hidden="true" />Disciplinas</dt>
          <dd>
            <ul>{clan.disciplines.map((d) => <li key={d}>{DISCIPLINE_LABELS[d] ?? d}</li>)}</ul>
          </dd>
        </div>
        <div>
          <dt><Sparkles aria-hidden="true" />Dons</dt>
          <dd>{clan.strengths ?? "—"}</dd>
        </div>
        <div>
          <dt><Moon aria-hidden="true" />Perdição</dt>
          <dd>{clan.bane ?? "—"}</dd>
        </div>
      </dl>
      <footer>
        {clan.affiliations.length > 0 && (
          <p>Afiliações típicas: {clan.affiliations.map((a) => AFFILIATION_LABELS[a] ?? a).join(" · ")}</p>
        )}
        {source && <p>Fonte: {source}</p>}
      </footer>
    </article>
  );
}

export default async function CodicePage() {
  const [{ entries, clanCount }, portraits, resolve] = await Promise.all([getCodexDossiers(), publicPortraits(), published("clas")]);
  return (
    <div className={`codex-clans ${initials.variable}`}>
      {clanCount === 0 ? (
        <p className="col-span-full py-24 text-center">Os registros dos clãs não puderam ser carregados agora. Tente de novo em instantes.</p>
      ) : (
        <>
          <ClanIndex clanCount={clanCount} entries={entries.map(({ id, name }) => ({ id, name }))} />
          <div className="min-w-0">
            {entries.map((clan) => <ClanDossier key={clan.id} clan={clan} portrait={resolve(clan.id, "portrait", portraits.get(clan.id) ?? null) ?? undefined} />)}
          </div>
        </>
      )}
    </div>
  );
}
