import { queryNight } from "@/lib/night-server";
import { Whispers } from "./whispers";
import { Laws } from "./laws";
import Link from "next/link";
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
        <div className="sheet-status">
          <StatusBadge status={character.status} />
        </div>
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

function PersonalPanel({ unread }: { unread: number }) {
  const items = [
    { title: "Vínculos", href: "/app/vinculos", Icon: UsersRound },
    { title: "Anotações pessoais", href: "/app/anotacoes", Icon: NotebookPen },
    { title: "Mensagens", href: "/app/mensagens", Icon: Mail },
  ];

  return (
    <aside className="personal" aria-label="Acessos pessoais">
      <ul>
        {items.map(({ title, Icon, href }) => (
          <li key={title}>
            <Link href={href}>
              <Icon aria-hidden />
              {title}
              {href === "/app/mensagens" && unread > 0 && (
                <span className="rounded-full bg-primary px-2 text-sm" aria-label={unread + " não lidas"}>
                  {unread}
                </span>
              )}
              <ChevronRight aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}

export default async function DashboardPage() {
  const [characters, profile] = await Promise.all([listMyCharacters(), getDashboardProfile()]);
  const unread = (
    await Promise.all(characters.map((c) => queryNight<number>("mail", "unread", { pc: c.id })))
  ).reduce<number>((total, n) => total + (n ?? 0), 0);
  const remainingSlots = Math.max(0, 1 - characters.length);
  const inReview = characters.filter((c) => c.status === "submitted").length;
  const ledger = [
    { label: "Vaga para personagem", value: remainingSlots, suffix: "de 1" },
    { label: "Em avaliação no Conselho", value: inReview, suffix: inReview === 1 ? "ficha" : "fichas" },
  ];

  return (
    <div className="player-home">
      <GothicShell dashboard navItems={APP_NAV} homeHref="/app" actions={<AccountActions />}>
        <NightAir />
        <div className="dashboard-content">
          <div className="welcome">
            <div>
              <h1>
                A <em>noite</em> continua onde você parou.
              </h1>
              <div data-divider aria-hidden />
            </div>
            <AvatarUploader currentUrl={profile?.avatarUrl ?? null} name={profile?.name ?? "Meu perfil"} />
          </div>

          <div className="ledger silver-frame">
            {ledger.map(({ label, value, suffix }) => (
              <div key={label}>
                <p>{label}</p>
                <p>
                  <strong>{value}</strong> {suffix}
                </p>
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
              <Link href="/app/personagens">
                Abrir Meu Grimório <ExternalLink aria-hidden />
              </Link>
            </div>
            <div className="dashboard-grid">
              <div className={characters.length ? "grid min-w-0 gap-8" : "empty-roster"}>
                {characters.length ? (
                  characters.map((character) => <SheetCard key={character.id} character={character} />)
                ) : (
                  <CharacterRoster characters={characters} />
                )}
              </div>
              <PersonalPanel unread={unread} />
            </div>
          </section>
        </div>
        <div data-divider aria-hidden />
        <Laws />
        <Whispers />
      </GothicShell>
    </div>
  );
}
