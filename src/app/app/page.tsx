import Link from "next/link";
import { Bodoni_Moda, Montserrat } from "next/font/google";
import { ChevronRight, ExternalLink, Mail, NotebookPen, UsersRound } from "lucide-react";
import { APP_NAV, DISCORD_INVITE_URL } from "@/lib/site-nav";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { CharacterRoster } from "@/components/vermillion/character-roster";
import { AccountActions } from "@/components/vermillion/auth/account-actions";
import { AvatarUploader } from "@/components/vermillion/avatar-uploader";
import { StatusBadge } from "@/components/vermillion/status-badge";
import { listMyCharacters } from "@/lib/characters";
import { characterHref } from "@/lib/wizard-steps";
import { getDashboardProfile } from "@/lib/profile";
import type { CharacterSummary } from "@/types/character";
import { NightAir } from "./night-air";
import "./dashboard.css";

const montserrat = Montserrat({ subsets: ["latin"], variable: "--dashboard-sans" });
const bodoni = Bodoni_Moda({ subsets: ["latin"], style: "italic", variable: "--dashboard-italic" });

function SheetCard({ character }: { character: CharacterSummary }) {
  return (
    <Link href={characterHref(character)} className="sheet-card silver-frame">
      <div className="portrait silver-frame">
        {character.portraitUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- URL assinada de curta duração
          <img src={character.portraitUrl} alt="" />
        )}
      </div>
      <div className="sheet-info">
        <div className="sheet-status"><StatusBadge status={character.status} /></div>
        <h3>{character.name}</h3>
        <div className="flex justify-between gap-2">
          <span>Progresso da ficha</span>
          <span>{character.completion}%</span>
        </div>
        <progress aria-label="Progresso da ficha" value={character.completion} max={100} />
      </div>
    </Link>
  );
}

function PersonalPanel() {
  const items = [
    { title: "Vínculos", Icon: UsersRound },
    { title: "Anotações pessoais", Icon: NotebookPen },
    { title: "Mensagens", Icon: Mail },
  ];

  return (
    <aside className="personal" aria-label="Acessos pessoais">
      <ul>
        {items.map(({ title, Icon }) => (
          <li key={title} title="Indisponível">
            <Icon aria-hidden />
            {title}
            <span className="sr-only">Indisponível</span>
            <ChevronRight aria-hidden />
          </li>
        ))}
      </ul>
    </aside>
  );
}

export default async function DashboardPage() {
  const [characters, profile] = await Promise.all([listMyCharacters(), getDashboardProfile()]);
  const remainingSlots = Math.max(0, 1 - characters.length);
  const inReview = characters.filter((c) => c.status === "submitted").length;
  const ledger = [
    { label: "Vaga para personagem", value: remainingSlots, suffix: "de 1" },
    { label: "Em avaliação no Conselho", value: inReview, suffix: inReview === 1 ? "ficha" : "fichas" },
  ];

  return (
    <div className={`player-home ${montserrat.variable} ${bodoni.variable}`}>
      <GothicShell dashboard navItems={APP_NAV} homeHref="/app" actions={<AccountActions />}>
        <NightAir />
        <div className="dashboard-content">
          <div className="welcome">
            <div>
              <h1>A <em>noite</em> continua onde você parou.</h1>
              <div data-divider aria-hidden />
            </div>
            <AvatarUploader currentUrl={profile?.avatarUrl ?? null} name={profile?.name ?? "Meu perfil"} />
          </div>

          <div className="ledger silver-frame">
            {ledger.map(({ label, value, suffix }) => (
              <div key={label}>
                <p>{label}</p>
                <p><strong>{value}</strong> {suffix}</p>
              </div>
            ))}
            <div className="news">
              <p>Novidades da crônica</p>
              <p>Nenhum anúncio novo do Conselho no momento.</p>
              <a href={DISCORD_INVITE_URL} target="_blank" rel="noreferrer">
                Acompanhar no Discord <ExternalLink aria-hidden />
              </a>
            </div>
          </div>

          <section aria-labelledby="roster-heading">
            <div className="roster-heading">
              <h2 id="roster-heading">Seus personagens</h2>
              <div data-divider aria-hidden />
              <Link href="/app/personagens">Abrir Meu Grimório <ExternalLink aria-hidden /></Link>
            </div>
            <div className="dashboard-grid">
              <div className={characters.length ? "grid min-w-0 gap-8" : "empty-roster"}>
                {characters.length ? characters.map(character => (
                  <SheetCard key={character.id} character={character} />
                )) : <CharacterRoster characters={characters} />}
              </div>
              <PersonalPanel />
            </div>
          </section>
        </div>
        <div data-divider aria-hidden />
      </GothicShell>
    </div>
  );
}
