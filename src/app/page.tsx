import Link from "next/link";
import Image from "next/image";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { OrnateFrame } from "@/components/vermillion/ornate-frame";
import { TornEdge } from "@/components/vermillion/blood/torn-edge";
import { EmberField } from "@/components/vermillion/atmosphere/ember-field";
import { BloodMist } from "./app/blood-mist";
import { FogDrift } from "@/components/vermillion/atmosphere/fog-drift";
import { DossierCard } from "@/components/vermillion/dossier-card";
import { DISCORD_INVITE_URL } from "@/lib/site-nav";
import { FACTIONS, MASQUERADE_TEXT } from "@/lib/chronicle-setting";
import { getCodexClans } from "@/lib/codex";
import { getPublicGallery } from "@/lib/public-gallery";
import { DISCIPLINE_LABELS, LINEAGE_LABELS } from "@/lib/v5-labels";

import { npcImageUrl } from "@/lib/npc-groups";
import { publicPortraits } from "@/lib/clan-portraits";
import { NightCarousel, NightMotion } from "./night-carousel";
import "./night.css";

const pictures: Record<string, string> = {
  "A Camarilla": "camarilla-ankh",
  "Os Anarquistas": "anarchs",
  "O Sabá": "sabbat",
  "A Segunda Inquisição": "second-inquisition",
};
const introduction = [
  ["A Crônica", "Londres, 2027. Ambição, facções e uma guerra silenciosa."],
  ["Vermillion", "Uma crônica de Vampiro: A Máscara escrita por quem vive a noite."],
  ["O Arquivo", "Personagens, histórias e segredos que moldam a crônica."],
];

function Crest({ priority = false }) {
  return (
    <span className="crest">
      <Image
        src="/landing/crest.png"
        alt="Vermillion"
        width={2220}
        height={1248}
        sizes="470px"
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
      />
      <i className="drop" aria-hidden />
    </span>
  );
}

function Rule() {
  return (
    <div aria-hidden className="ruby-rule">
      <i />
    </div>
  );
}

function Heading({ title, subtitle, after = false }: { title: string; subtitle?: string; after?: boolean }) {
  const copy = subtitle && <p>{subtitle}</p>;
  return (
    <header className="night-heading">
      <div data-divider aria-hidden />
      <h2>{title}</h2>
      {!after && copy}
      <Rule />
      {after && copy}
    </header>
  );
}

function Bats() {
  return (
    <div className="night-bats" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <svg key={i} viewBox="0 0 80 36" fill="#040103">
          <path d="M40 17Q23 0 0 3Q9 5 9 15Q19 11 24 22Q31 17 40 30Z" />
          <path d="M40 17Q57 0 80 3Q71 5 71 15Q61 11 56 22Q49 17 40 30Z" />
          <path d="M35 9L40 14L45 9Q44 26 40 32Q36 26 35 9" />
        </svg>
      ))}
    </div>
  );
}

/**
 * O caminho de um personagem pelo arquivo é de fato uma sequência
 * (criar → revisar → viver a crônica), por isso os numerais romanos.
 */
const ARCHIVE_STEPS = [
  {
    numeral: "I",
    title: "O Abraço",
    image: "/landing/passo-abraco.webp",
    description:
      "Um roteiro de criação em etapas, com prévia viva do dossiê a cada decisão — nunca uma ficha em branco intimidando sozinha.",
  },
  {
    numeral: "II",
    title: "O Conselho",
    image: "/landing/passo-conselho.webp",
    description:
      "Narradores revisam, comentam e aprovam com justificativa registrada — nunca uma aprovação forjada ou silenciosa.",
  },
  {
    numeral: "III",
    title: "Ficha Viva",
    image: "/landing/passo-ficha.webp",
    description:
      "Atributos, Disciplinas, Humanidade e História num único arquivo que acompanha o personagem da criação à publicação.",
  },
];

const primaryCta = "landing-cta primary";
const secondaryCta = "landing-cta";

export default async function LandingPage() {
  const [clans, gallery, portraits] = await Promise.all([getCodexClans(), getPublicGallery(), publicPortraits()]);
  for (const clan of clans) {
    if (clan.portrait) portraits.set(clan.id, npcImageUrl(clan.portrait)!);
    else if (clan.portrait === "") portraits.delete(clan.id);
  }
  const featured = gallery.slice(0, 4);
  const order = [
    "banu_haqim",
    "brujah",
    "gangrel",
    "hecata",
    "lasombra",
    "malkavian",
    "ministry",
    "nosferatu",
    "ravnos",
    "salubri",
    "toreador",
    "tremere",
    "tzimisce",
    "ventrue",
  ];
  const lineages = [...clans].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));

  return (
    <GothicShell dashboard>
      <div className="night">
        <NightMotion />
        <div className="landing-air" aria-hidden>
          <BloodMist />
          <FogDrift />
          <EmberField density={0.35} />
        </div>
        <section className="night-hero">
          <div className="london-view" aria-hidden>
            <i />
          </div>
          <Bats />
          <Crest priority />
          <h1>
            A eternidade tem um preço.
            <br /> E Londres cobra em sangue.
          </h1>
          <Rule />
          <p>
            Sob as luzes de Londres, uma sociedade imortal governa nas sombras. Entre intrigas, alianças e uma
            guerra silenciosa prestes a despertar, cada escolha pode custar sua humanidade. Qual será o seu legado?
          </p>
          <div className="night-actions">
            <Link href="/cadastro" className={primaryCta}>
              <OrnateFrame size="sm" className="metal" />
              Iniciar o Abraço
            </Link>
            <Link href="#cenario" className={secondaryCta}>
              <OrnateFrame size="sm" className="metal" />
              Explorar o Universo
            </Link>
          </div>
          <a className="descend" href="#cronica" aria-label="Conhecer a crônica" />
        </section>

        <section id="cronica">
          <Heading title="Vermillion" />
          <p className="presentation">
            Vermillion é uma crônica de interpretação por texto, jogada em um servidor de Discord, ambientada na
            Londres de 2027. Usamos as regras de Vampiro: A Máscara, 5ª edição — mas a crônica em si é nossa: suas
            ruas, suas facções, suas intrigas e seus anoiteceres são obra de quem narra e joga aqui.
          </p>
          <NightCarousel initial={1} labels={introduction.map(([title]) => title)}>
            {introduction.map(([title, text], i) => (
              <article key={title} className="silver-card">
                <OrnateFrame className="metal" />
                <div className={"art story-" + i}>
                  {i === 1 ? (
                    <Crest />
                  ) : (
                    <Image fill sizes="360px" alt="" src={"/landing/cronica-" + (i + 1) + ".webp"} />
                  )}
                  {i === 2 && <i className="flame" />}
                </div>
                <Rule />
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </NightCarousel>
          <p className="epilogue">
            Este site é o arquivo oficial da crônica: onde cada jogador cria seu personagem, acompanha sua Ficha
            Viva através da história, e onde o Conselho de narradores revisa e aprova cada novo nome antes que ele
            entre para a galeria dos condenados.
          </p>
        </section>

        <section id="cenario">
          <Heading
            title="Londres, 2027"
            subtitle="Uma cidade que aprendeu a temer a própria sombra — e a viver dentro dela mesmo assim."
          />
          <div className="factions">
            {FACTIONS.map(({ title, body }) => (
              <article key={title} className="silver-card">
                <OrnateFrame className="metal" />
                <div className={"art " + pictures[title]}>
                  <Image
                    src={"/londres/london-2027-" + pictures[title] + ".webp"}
                    alt=""
                    fill
                    sizes="(max-width: 740px) 95vw, 540px"
                  />
                  {pictures[title] === "sabbat" && (
                    <>
                      <i className="flame" />
                      <i className="flame" />
                      <i className="flame" />
                      <i className="flame" />
                    </>
                  )}
                </div>
                <h3>{title}</h3>
                <Rule />
                <p>{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="masquerade">
          <TornEdge side="top" seed={5} />
          <figure>
            <OrnateFrame size="lg" />
            <figcaption>
              <h2>A Máscara</h2>
              <Rule />
            </figcaption>
            <blockquote>{MASQUERADE_TEXT}</blockquote>
            <div data-divider aria-hidden />
          </figure>
          <TornEdge side="bottom" seed={9} />
        </section>

        {lineages.length > 0 && (
          <section className="lineages">
            <Heading
              title="Os clãs da noite"
              subtitle="Catorze linhagens, cada uma com seus dons e sua maldição. Toda eternidade começa escolhendo uma delas."
            />
            <NightCarousel initial={2} labels={lineages.map((clan) => clan.name)}>
              {lineages.map((clan) => (
                <Link key={clan.id} href={"/codice#" + clan.id}>
                  <div className="night-oval">
                    <div>
                      {portraits.has(clan.id) ? (
                        <Image unoptimized src={portraits.get(clan.id)!} fill alt="" />
                      ) : (
                        clan.name.charAt(0)
                      )}
                    </div>
                    <i />
                  </div>
                  <h3>{clan.name}</h3>
                  <Rule />
                  <p>{clan.disciplines.map((d) => DISCIPLINE_LABELS[d] ?? d).join(", ")}</p>
                </Link>
              ))}
            </NightCarousel>
            <Link href="/codice" className={secondaryCta}>
              <OrnateFrame size="sm" className="metal" />
              Abrir o Códice
            </Link>
          </section>
        )}

        <section className="system-night">
          <div className="ankh" aria-hidden>
            ☥
          </div>
          <h2>
            Vampiro: <span>A Máscara</span>
          </h2>
          <Rule />
          <div className="eclipse">
            <Image
              unoptimized
              src="/landing/sistema-destaque.webp"
              alt="Vampira sob luzes vermelhas e violetas"
              width={1298}
              height={495}
            />
            <OrnateFrame className="metal" />
            <i aria-hidden />
          </div>
          <div className="system-copy">
            <p>
              <strong>Vampiro: A Máscara</strong> é um RPG de horror pessoal e político: jogadores interpretam
              vampiros que lutam contra a própria Fome e tentam preservar a Humanidade — ou o que sobrou dela — em
              meio a sociedades secretas, intrigas de poder e a ameaça constante de serem descobertos.
            </p>
            <p>
              Vermillion usa a 5ª edição do sistema para contar sua própria história. Nenhuma regra é reinventada
              aqui, mas também não reproduzimos o manual original — cada resumo de clã, Disciplina ou mérito usado
              no site tem sua fonte registrada.
            </p>
          </div>
        </section>

        <section className="steps">
          <Heading
            title="Como o arquivo funciona"
            after
            subtitle="Do primeiro nome à galeria pública, cada personagem passa pelas mesmas três etapas."
          />
          <ol>
            {ARCHIVE_STEPS.map((step) => (
              <li key={step.title} className="silver-card">
                <OrnateFrame className="metal" />
                <div className="art">
                  <Image alt="" src={step.image} width={445} height={247} />
                  {step.numeral === "I" && <i className="drop" />}
                  {step.numeral === "II" && (
                    <>
                      <i className="flame" />
                      <i className="flame" />
                    </>
                  )}
                </div>
                <span aria-hidden>{step.numeral}</span>
                <h3>{step.title}</h3>
                <Rule />
                <p>{step.description}</p>
                <i className="connection" aria-hidden />
              </li>
            ))}
          </ol>
        </section>

        {featured.length > 0 && (
          <section className="convicts">
            <Heading
              title="Os Condenados"
              subtitle="Os nomes que já atravessaram o Conselho e entraram para a galeria pública."
            />
            <div aria-hidden className="petals">
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className="gallery-night">
              {featured.map((character) => (
                <div key={character.id} className="silver-card">
                  <OrnateFrame className="metal" />
                  <DossierCard
                    href={`/codice/condenados/${character.slug}`}
                    name={character.name}
                    portraitUrl={character.portraitUrl}
                    concept={character.concept}
                    lineage={character.lineage === "clan" ? character.clanName : LINEAGE_LABELS[character.lineage]}
                    footer={character.ownerUsername ? `por @${character.ownerUsername}` : null}
                    className="portrait-night"
                  />
                </div>
              ))}
            </div>
            <div className="mt-10 text-center">
              <Link href="/codice/condenados" className={secondaryCta}>
                <OrnateFrame size="sm" className="metal" />
                Ver todos os condenados
              </Link>
            </div>
          </section>
        )}

        <section className="invitation">
          <div className="gate" aria-hidden />
          <div className="arch" aria-hidden />
          <div className="fangs" aria-hidden />
          <span>@here</span>
          <h2>A crônica está aberta.</h2>
          <Rule />
          <p>
            Vermillion é jogado em tempo real, em texto, dentro de um servidor de Discord — é lá que a história
            acontece de verdade. Este site é só o arquivo; a crônica é o Discord. Se você quer um lugar à mesa,
            comece por lá.
          </p>
          <div className="night-actions">
            <a href={DISCORD_INVITE_URL} target="_blank" rel="noreferrer" className={primaryCta}>
              <OrnateFrame size="sm" className="metal" />
              <svg aria-hidden width="26" viewBox="0 0 24 20" fill="currentColor">
                <path
                  fillRule="evenodd"
                  d="M5 3L9 2L10 4H14L15 2L19 3Q23 8 23 15L18 18L16 16L18 15Q12 17 6 15L8 16L6 18L1 15Q1 8 5 3M7 10a2 2.4 0 1 0 4 0a2 2.4 0 1 0-4 0M13 10a2 2.4 0 1 0 4 0a2 2.4 0 1 0-4 0"
                />
              </svg>
              Entrar no Discord
            </a>
            <Link href="/cadastro" className={secondaryCta}>
              <OrnateFrame size="sm" className="metal" />
              Saiba mais sobre o servidor
            </Link>
          </div>
          <div className="ankh" aria-hidden>
            ☥
          </div>
        </section>

        <section className="credits">
          <div>
            <Image src="/landing/signature.webp" unoptimized width={210} height={90} alt="Vermillion" />
          </div>
          <p>
            Vermillion é escrita e mantida por um grupo de narradores-desenvolvedores, como projeto de fã sem fins
            lucrativos. Este site é o arquivo oficial da crônica — nenhuma parte do material original de Vampiro: A
            Máscara é reproduzida integralmente, apenas resumos autorais, sempre com referência à fonte.
          </p>
        </section>
      </div>
    </GothicShell>
  );
}
