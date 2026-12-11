import Link from "next/link";
import Image from "next/image";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { LoreDivider } from "@/components/vermillion/lore-divider";
import { WaxSeal } from "@/components/vermillion/wax-seal";
import { OrnateFrame } from "@/components/vermillion/ornate-frame";
import { PageTransition } from "@/components/vermillion/page-transition";
import { HeroParallax } from "@/components/vermillion/parallax/hero-parallax";
import { ParallaxSection } from "@/components/vermillion/parallax/parallax-section";
import { TornEdge } from "@/components/vermillion/blood/torn-edge";
import { EmberField } from "@/components/vermillion/atmosphere/ember-field";
import { FeatureImage } from "@/components/vermillion/feature-image";
import { DossierCard } from "@/components/vermillion/dossier-card";
import { DISCORD_INVITE_URL } from "@/lib/site-nav";
import { getCodexClans } from "@/lib/codex";
import { getPublicGallery } from "@/lib/public-gallery";
import { clanImageUrl } from "@/lib/clan-images";
import { DISCIPLINE_LABELS, LINEAGE_LABELS } from "@/lib/v5-labels";

/**
 * Fundos das seções (public/sections/, 2560×1440) e imagens em destaque
 * (public/landing/). Enquanto um arquivo não existir, aparece um
 * degradê/placeholder no lugar — nada quebra. Tabela de tamanhos em
 * docs/design/redesign-plan.md §16.
 */
const SECTION_IMAGES = {
  heroForeground: "/sections/hero-foreground.webp",
  cronica: "/sections/cronica.webp",
  londres: "/sections/londres.webp",
  mascara: "/sections/mascara.webp",
  clas: "/sections/clas.webp",
  sistema: "/sections/sistema.webp",
  arquivo: "/sections/arquivo.webp",
  condenados: "/sections/condenados.webp",
  discord: "/sections/discord.webp",
};

const CRONICA_IMAGES = ["/landing/cronica-1.webp", "/landing/cronica-2.webp", "/landing/cronica-3.webp"];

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

const FACTIONS = [
  {
    title: "A Camarilla",
    image: "/landing/faccao-camarilla.webp",
    body: "Depois de 2012, quando a Segunda Inquisição devastou grande parte da sociedade vampírica londrina, a Camarilla reconstruiu seu domínio sobre a cidade — hierarquia, influência política, controle territorial. Hoje ela é a autoridade inconteste. Por baixo da aparência de ordem e unidade, porém, vivem rivalidades antigas, disputas de influência e alianças que nunca foram tão sólidas quanto parecem.",
  },
  {
    title: "Os Anarquistas",
    image: "/landing/faccao-anarquistas.webp",
    body: "Mantêm presença em territórios menores, com uma autonomia tolerada — desde que nunca ameacem diretamente a autoridade da Camarilla. A convivência é relativamente pacífica: a estabilidade da cidade beneficia também quem vive à margem de sua hierarquia.",
  },
  {
    title: "O Sabá",
    image: "/landing/faccao-saba.webp",
    body: "Prepara uma expansão silenciosa. Aproveitando as fragilidades da Camarilla, a seita já estabelece influência em cidades menores ao redor de Londres, planejando uma ofensiva gradual contra um dos principais redutos de seus inimigos. Entre suas operações, há indícios de experimentos conduzidos por um poderoso ancião Tzimisce — suas verdadeiras intenções permanecem desconhecidas.",
  },
  {
    title: "A Segunda Inquisição",
    image: "/landing/faccao-inquisicao.webp",
    body: "A ameaça mais perigosa continua sendo a mesma de sempre. A sociedade vampírica se reorganizou, mas a lembrança das caçadas de 2012 segue viva. Operações clandestinas, agentes religiosos e organizações de inteligência continuam de prontidão — e qualquer violação significativa da Máscara pode despertar os caçadores outra vez, colocando toda a cidade em risco.",
  },
];

const MASQUERADE_TEXT =
  "Para a população humana, vampiros continuam sendo criaturas de histórias, lendas e ficção — sua existência real preservada pela Máscara. Mas certas organizações religiosas, militares e de inteligência conhecem, ou suspeitam, a verdade, e investigam em segredo para encontrá-los e eliminá-los. Assim Londres vive sua aparente estabilidade: a Camarilla governa, os Anarquistas coexistem nas margens, o Sabá conspira nas sombras — e todos precisam evitar que a humanidade descubra o que de fato habita a cidade.";

const primaryCta =
  "hover-glow-cta inline-flex items-center justify-center rounded-sm bg-primary px-6 py-3 font-badge text-xs uppercase tracking-[0.14em] text-primary-foreground hover:bg-primary/80";
const secondaryCta =
  "inline-flex items-center justify-center rounded-sm border border-border bg-background/30 px-6 py-3 font-badge text-xs uppercase tracking-[0.14em] text-ink-muted backdrop-blur-sm transition-colors hover:border-ornament-gold/60 hover:text-foreground";

export default async function LandingPage() {
  const [clans, gallery] = await Promise.all([getCodexClans(), getPublicGallery()]);
  const featured = gallery.slice(0, 4);

  return (
    <GothicShell>
      {/* Hero — composição centralizada original, agora em camadas de parallax. */}
      <HeroParallax image="/hero.webp" foreground={SECTION_IMAGES.heroForeground}>
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-5 px-6 py-12 text-center md:py-16">
          <PageTransition>
            <Image
              src="/vermillion-wordmark.webp"
              alt="Vermillion"
              width={1915}
              height={821}
              priority
              className="h-auto w-full max-w-[200px] sm:max-w-xs md:max-w-sm lg:max-w-md"
            />
          </PageTransition>
          <PageTransition delay={0.08}>
            <h1 className="font-display text-[1.75rem] leading-tight text-ink-ivory italic md:text-[2.5rem]">
              A eternidade tem um preço. E Londres cobra em sangue.
            </h1>
          </PageTransition>
          <PageTransition delay={0.16}>
            <p className="max-w-xl text-balance text-sm text-ink-ivory/75 md:text-base">
              Sob as luzes de Londres, uma sociedade imortal governa nas sombras. Entre intrigas, alianças e uma
              guerra silenciosa prestes a despertar, cada escolha pode custar sua humanidade. Qual será o seu
              legado?
            </p>
          </PageTransition>
          <PageTransition delay={0.24}>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/cadastro" className={primaryCta}>
                Iniciar o Abraço
              </Link>
              <Link href="#cenario" className={secondaryCta}>
                Explorar o Universo
              </Link>
            </div>
          </PageTransition>
        </div>
      </HeroParallax>

      {/* A crônica — texto central e tríptico de imagens */}
      <ParallaxSection id="cronica" image={SECTION_IMAGES.cronica} tone="wine" className="scroll-mt-16">
        <div className="mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-center px-6 py-28">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="title-display text-5xl md:text-6xl">Vermillion</h2>
            <LoreDivider className="mx-auto my-8 max-w-xs" animateOnMount />
            <p className="text-pretty text-lg leading-relaxed text-ink-ivory/85">
              Vermillion é uma crônica de interpretação por texto, jogada em um servidor de Discord, ambientada na
              Londres de 2027. Usamos as regras de Vampiro: A Máscara, 5ª edição — mas a crônica em si é nossa: suas
              ruas, suas facções, suas intrigas e seus anoiteceres são obra de quem narra e joga aqui.
            </p>
          </div>
          <div className="mx-auto mt-16 grid w-full max-w-5xl grid-cols-3 items-center gap-3 sm:gap-6">
            <FeatureImage src={CRONICA_IMAGES[0]} ratio="4 / 5" />
            <FeatureImage src={CRONICA_IMAGES[1]} ratio="4 / 5" className="scale-[1.08] shadow-[0_40px_80px_-30px_rgba(0,0,0,1)]" />
            <FeatureImage src={CRONICA_IMAGES[2]} ratio="4 / 5" />
          </div>
          <p className="mx-auto mt-16 max-w-2xl text-center text-pretty text-ink-muted">
            Este site é o arquivo oficial da crônica: onde cada jogador cria seu personagem, acompanha sua Ficha Viva
            através da história, e onde o Conselho de narradores revisa e aprova cada novo nome antes que ele entre para
            a galeria dos condenados.
          </p>
        </div>
      </ParallaxSection>

      {/* Londres, 2027 — as facções em quatro painéis */}
      <ParallaxSection id="cenario" image={SECTION_IMAGES.londres} className="scroll-mt-16">
        <div className="mx-auto max-w-6xl px-6 py-28 md:py-36">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="title-display text-5xl md:text-6xl">Londres, 2027</h2>
            <p className="mt-5 text-pretty text-lg text-ink-muted">
              Uma cidade que aprendeu a temer a própria sombra — e a viver dentro dela mesmo assim.
            </p>
          </div>
          <LoreDivider className="mx-auto my-14 max-w-sm" />
          <div className="grid gap-6 md:grid-cols-2">
            {FACTIONS.map((faction) => (
              <article
                key={faction.title}
                className="group overflow-hidden rounded-sm border border-border/70 bg-background/75 backdrop-blur-md transition-[border-color] duration-300 hover:border-ornament-gold/50"
              >
                <FeatureImage
                  src={faction.image}
                  ratio="16 / 9"
                  monogram={faction.title.replace(/^(A|O|Os|As) /, "").charAt(0)}
                  frame={false}
                  className="rounded-none border-0 border-b border-border/60 shadow-none"
                  imageClassName="group-hover:scale-[1.03]"
                />
                <div className="p-6 md:p-8">
                  <h3 className="font-display text-3xl text-foreground">{faction.title}</h3>
                  <p className="mt-3 text-pretty text-[0.95rem] leading-relaxed text-ink-ivory/75">{faction.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </ParallaxSection>

      {/* A Máscara — síntese do cenário */}
      <ParallaxSection image={SECTION_IMAGES.mascara} overlay="crimson">
        <TornEdge side="top" seed={5} />
        <div className="mx-auto flex min-h-[100svh] max-w-5xl items-center px-6 py-28">
          <figure className="relative mx-auto max-w-4xl px-6 py-14 md:px-16 md:py-20">
            <OrnateFrame size="lg" />
            <figcaption className="text-center">
              <span className="title-display text-4xl md:text-5xl">A Máscara</span>
            </figcaption>
            <blockquote className="mt-10 text-center font-display text-xl leading-[1.55] text-ink-ivory italic md:text-[1.7rem]">
              {MASQUERADE_TEXT}
            </blockquote>
          </figure>
        </div>
        <TornEdge side="bottom" seed={9} />
      </ParallaxSection>

      {/* Os clãs — faixa com a arte de cada clã, leva ao Códice */}
      {clans.length > 0 ? (
        <ParallaxSection image={SECTION_IMAGES.clas} tone="wine">
          <div className="mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-center px-6 py-28">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="title-display text-5xl md:text-6xl">Os clãs da noite</h2>
              <p className="mt-5 text-pretty text-lg text-ink-muted">
                Catorze linhagens, cada uma com seus dons e sua maldição. Toda eternidade começa escolhendo uma delas.
              </p>
            </div>
            <ul className="-mx-6 mt-14 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-4 [scrollbar-width:thin]">
              {clans.map((clan) => (
                <li key={clan.id} className="w-44 shrink-0 snap-start sm:w-52">
                  <Link href={`/codice#${clan.id}`} className="group block">
                    <FeatureImage
                      src={clanImageUrl(clan.id)}
                      ratio="3 / 4"
                      monogram={clan.name.charAt(0)}
                      frame={false}
                      className="transition-[border-color,transform] duration-300 group-hover:-translate-y-0.5 group-hover:border-ornament-gold/70"
                      imageClassName="group-hover:scale-[1.03]"
                    />
                    <p className="mt-3 font-display text-xl text-foreground">{clan.name}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {clan.disciplines.map((d) => DISCIPLINE_LABELS[d] ?? d).join(", ")}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-10 text-center">
              <Link href="/codice" className={secondaryCta}>
                Abrir o Códice
              </Link>
            </div>
          </div>
        </ParallaxSection>
      ) : null}

      {/* Vampiro: A Máscara — texto central sobre imagem panorâmica */}
      <ParallaxSection image={SECTION_IMAGES.sistema}>
        <div className="mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-center px-6 py-28">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="title-display text-4xl md:text-5xl">Vampiro: A Máscara</h2>
            <LoreDivider className="mx-auto my-8 max-w-xs" />
          </div>
          <FeatureImage src="/landing/sistema-destaque.webp" ratio="21 / 9" className="mx-auto w-full" />
          <div className="mx-auto mt-12 grid max-w-4xl gap-8 text-pretty md:grid-cols-2 md:gap-12">
            <p className="text-lg leading-relaxed text-ink-ivory/85">
              Vampiro: A Máscara é um RPG de horror pessoal e político: jogadores interpretam vampiros que lutam contra
              a própria Fome e tentam preservar a Humanidade — ou o que sobrou dela — em meio a sociedades secretas,
              intrigas de poder e a ameaça constante de serem descobertos.
            </p>
            <p className="leading-relaxed text-ink-muted">
              Vermillion usa a 5ª edição do sistema para contar sua própria história. Nenhuma regra é reinventada aqui,
              mas também não reproduzimos o manual original — cada resumo de clã, Disciplina ou mérito usado no site tem
              sua fonte registrada.
            </p>
          </div>
        </div>
      </ParallaxSection>

      {/* Como o arquivo funciona — três etapas com imagem */}
      <ParallaxSection image={SECTION_IMAGES.arquivo} tone="wine">
        <div className="mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-center px-6 py-28">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="title-display text-4xl md:text-5xl">Como o arquivo funciona</h2>
            <p className="mt-5 text-pretty text-lg text-ink-muted">
              Do primeiro nome à galeria pública, cada personagem passa pelas mesmas três etapas.
            </p>
          </div>
          <ol className="mt-14 grid gap-8 md:grid-cols-3">
            {ARCHIVE_STEPS.map((step) => (
              <li key={step.title} className="text-center">
                <FeatureImage src={step.image} ratio="3 / 2" monogram={step.numeral} />
                <span aria-hidden="true" className="mt-6 block font-display text-4xl leading-none text-accent-crimson-bright">
                  {step.numeral}
                </span>
                <h3 className="mt-3 font-display text-3xl text-foreground">{step.title}</h3>
                <p className="mx-auto mt-3 max-w-xs text-pretty text-sm leading-relaxed text-ink-muted">{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </ParallaxSection>

      {/* Os Condenados — prévia da galeria pública (só se houver publicados) */}
      {featured.length > 0 ? (
        <ParallaxSection image={SECTION_IMAGES.condenados}>
          <div className="mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-center px-6 py-28">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="title-display text-4xl md:text-5xl">Os Condenados</h2>
              <p className="mt-5 text-pretty text-lg text-ink-muted">
                Os nomes que já atravessaram o Conselho e entraram para a galeria pública.
              </p>
            </div>
            <div className="mx-auto mt-14 flex w-full flex-wrap justify-center gap-6">
              {featured.map((character) => (
                <div key={character.id} className="w-full sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)]">
                <DossierCard
                  href={`/personagens/${character.slug}`}
                  name={character.name}
                  portraitUrl={character.portraitUrl}
                  concept={character.concept}
                  lineage={character.lineage === "clan" ? character.clanName : LINEAGE_LABELS[character.lineage]}
                  footer={character.ownerUsername ? `por @${character.ownerUsername}` : null}
                  className="bg-background/80 backdrop-blur-md"
                />
                </div>
              ))}
            </div>
            <div className="mt-10 text-center">
              <Link href="/personagens" className={secondaryCta}>
                Ver todos os condenados
              </Link>
            </div>
          </div>
        </ParallaxSection>
      ) : null}

      {/* Convite para o Discord */}
      <ParallaxSection image={SECTION_IMAGES.discord} overlay="crimson">
        <EmberField density={0.7} />
        <div className="relative mx-auto flex min-h-[100svh] max-w-3xl flex-col items-center justify-center gap-7 px-6 py-28 text-center">
          <h2 className="title-display text-5xl md:text-6xl">
            <span className="mb-4 block font-badge text-2xl tracking-[0.06em] text-ornament-gold md:text-3xl">@here</span>
            A crônica está aberta.
          </h2>
          <p className="max-w-xl text-pretty text-lg text-ink-ivory/90">
            Vermillion é jogado em tempo real, em texto, dentro de um servidor de Discord — é lá que a história
            acontece de verdade. Este site é só o arquivo; a crônica é o Discord. Se você quer um lugar à mesa,
            comece por lá.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href={DISCORD_INVITE_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-sm bg-ink-ivory px-7 py-3.5 font-badge text-xs uppercase tracking-[0.14em] text-background shadow-[0_12px_32px_-12px_rgba(0,0,0,0.8)] transition-colors hover:bg-white"
            >
              Entrar no Discord
            </a>
            <Link
              href="/cadastro"
              className="inline-flex items-center justify-center rounded-sm border border-ink-ivory/50 px-7 py-3.5 font-badge text-xs uppercase tracking-[0.14em] text-ink-ivory transition-colors hover:border-ink-ivory hover:bg-black/20"
            >
              Criar meu personagem
            </Link>
          </div>
        </div>
      </ParallaxSection>

      {/* Sobre quem mantém o arquivo */}
      <section className="border-t border-border/50">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-6 py-20 text-center">
          <WaxSeal size="sm" />
          <p className="max-w-xl text-pretty text-sm text-ink-muted">
            Vermillion é escrita e mantida por um grupo de narradores-desenvolvedores, como projeto de fã sem fins
            lucrativos. Este site é o arquivo oficial da crônica — nenhuma parte do material original de Vampiro: A
            Máscara é reproduzida integralmente, apenas resumos autorais, sempre com referência à fonte.
          </p>
        </div>
      </section>
    </GothicShell>
  );
}
