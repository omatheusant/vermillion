import Link from "next/link";
import Image from "next/image";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { WaxSeal } from "@/components/vermillion/wax-seal";
import { OrnateFrame } from "@/components/vermillion/ornate-frame";
import { PageTransition } from "@/components/vermillion/page-transition";
import { FilmGrainOverlay } from "@/components/vermillion/film-grain-overlay";
import { ParallaxLayer } from "@/components/vermillion/parallax-layer";
import { DISCORD_INVITE_URL } from "@/lib/site-nav";

/**
 * O caminho de um personagem pelo arquivo é de fato uma sequência
 * (criar → revisar → viver a crônica), por isso os numerais romanos.
 */
const ARCHIVE_STEPS = [
  {
    numeral: "I",
    title: "O Abraço",
    description:
      "Um roteiro de criação em etapas, com prévia viva do dossiê a cada decisão — nunca uma ficha em branco intimidando sozinha.",
  },
  {
    numeral: "II",
    title: "O Conselho",
    description:
      "Narradores revisam, comentam e aprovam com justificativa registrada — nunca uma aprovação forjada ou silenciosa.",
  },
  {
    numeral: "III",
    title: "Ficha Viva",
    description:
      "Atributos, Disciplinas, Humanidade e História num único arquivo que acompanha o personagem da criação à publicação.",
  },
];

const FACTIONS = [
  {
    title: "A Camarilla",
    standing: "Governa",
    body: "Depois de 2012, quando a Segunda Inquisição devastou grande parte da sociedade vampírica londrina, a Camarilla reconstruiu seu domínio sobre a cidade — hierarquia, influência política, controle territorial. Hoje ela é a autoridade inconteste. Por baixo da aparência de ordem e unidade, porém, vivem rivalidades antigas, disputas de influência e alianças que nunca foram tão sólidas quanto parecem.",
  },
  {
    title: "Os Anarquistas",
    standing: "Coexistem",
    body: "Mantêm presença em territórios menores, com uma autonomia tolerada — desde que nunca ameacem diretamente a autoridade da Camarilla. A convivência é relativamente pacífica: a estabilidade da cidade beneficia também quem vive à margem de sua hierarquia.",
  },
  {
    title: "O Sabá",
    standing: "Conspira",
    body: "Prepara uma expansão silenciosa. Aproveitando as fragilidades da Camarilla, a seita já estabelece influência em cidades menores ao redor de Londres, planejando uma ofensiva gradual contra um dos principais redutos de seus inimigos. Entre suas operações, há indícios de experimentos conduzidos por um poderoso ancião Tzimisce — suas verdadeiras intenções permanecem desconhecidas.",
  },
  {
    title: "A Segunda Inquisição",
    standing: "Caça",
    body: "A ameaça mais perigosa continua sendo a mesma de sempre. A sociedade vampírica se reorganizou, mas a lembrança das caçadas de 2012 segue viva. Operações clandestinas, agentes religiosos e organizações de inteligência continuam de prontidão — e qualquer violação significativa da Máscara pode despertar os caçadores outra vez, colocando toda a cidade em risco.",
  },
];

const MASQUERADE_TEXT =
  "Para a população humana, vampiros continuam sendo criaturas de histórias, lendas e ficção — sua existência real preservada pela Máscara. Mas certas organizações religiosas, militares e de inteligência conhecem, ou suspeitam, a verdade, e investigam em segredo para encontrá-los e eliminá-los. Assim Londres vive sua aparente estabilidade: a Camarilla governa, os Anarquistas coexistem nas margens, o Sabá conspira nas sombras — e todos precisam evitar que a humanidade descubra o que de fato habita a cidade.";

/** Rótulo de margem + filete vertical: a "nota do arquivista" de cada seção. */
function Marginalia({ children }: { children: string }) {
  return (
    <div className="flex items-center gap-3 md:flex-col md:items-start md:gap-4">
      <span className="marginalia">{children}</span>
      <span aria-hidden="true" className="h-px w-10 bg-ornament-gold/50 md:h-16 md:w-px" />
    </div>
  );
}

export default function LandingPage() {
  return (
    <GothicShell>
      {/* Hero — fotografia real (public/hero.webp, Londres 2027). No
          desktop o texto ocupa a metade esquerda e a torre do relógio
          fica livre à direita; no mobile a foto é recortada na torre. */}
      <section className="relative -mt-16 flex min-h-[100svh] items-end overflow-hidden md:items-center">
        <ParallaxLayer speed={0.16} className="absolute inset-x-0 -top-[8%] h-[116%]">
          <Image
            src="/hero.webp"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[82%_center] md:object-[88%_35%]"
          />
        </ParallaxLayer>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, var(--bg-obsidian) 0%, color-mix(in oklab, var(--bg-obsidian) 55%, transparent) 26%, transparent 55%)," +
              "linear-gradient(to bottom, color-mix(in oklab, var(--bg-obsidian) 80%, transparent) 0%, transparent 22%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden md:block"
          style={{
            background:
              "linear-gradient(to right, color-mix(in oklab, var(--bg-obsidian) 90%, black) 0%, color-mix(in oklab, var(--bg-obsidian) 62%, transparent) 32%, transparent 56%)",
          }}
        />

        <FilmGrainOverlay opacity={0.05} />

        <div className="relative mx-auto w-full max-w-6xl px-4 pt-32 pb-16 sm:px-6 md:py-24">
          <div className="flex max-w-xl flex-col items-center gap-6 text-center md:items-start md:text-left">
            <PageTransition>
              <Image
                src="/vermillion-wordmark.webp"
                alt="Vermillion"
                width={1915}
                height={821}
                priority
                className="-ml-1 h-auto w-full max-w-[240px] drop-shadow-[0_12px_40px_rgba(0,0,0,0.8)] sm:max-w-xs md:max-w-md"
              />
            </PageTransition>
            <PageTransition delay={0.1}>
              <h1 className="font-display text-[2rem] leading-[1.1] font-medium text-foreground md:text-[2.75rem]">
                A eternidade tem um preço. E Londres cobra em sangue.
              </h1>
            </PageTransition>
            <PageTransition delay={0.18}>
              <p className="max-w-md text-pretty text-[0.95rem] leading-relaxed text-ink-muted md:text-base">
                Sob as luzes de Londres, uma sociedade imortal governa nas sombras. Entre intrigas, alianças e uma
                guerra silenciosa prestes a despertar, cada escolha pode custar sua humanidade. Qual será o seu
                legado?
              </p>
            </PageTransition>
            <PageTransition delay={0.26}>
              <div className="flex w-full flex-col gap-3 pt-2 sm:w-auto sm:flex-row">
                <Link
                  href="/cadastro"
                  className="hover-glow-cta inline-flex h-12 items-center justify-center rounded-sm bg-primary px-8 font-badge text-xs uppercase tracking-[0.16em] text-primary-foreground shadow-[inset_0_1px_0_0_rgba(230,221,209,0.14)] transition-colors hover:bg-[color-mix(in_oklab,var(--accent-crimson-deep),var(--accent-crimson-bright)_22%)]"
                >
                  Iniciar o Abraço
                </Link>
                <Link
                  href="#cenario"
                  className="inline-flex h-12 items-center justify-center rounded-sm border border-ornament-gold/40 bg-background/30 px-8 font-badge text-xs uppercase tracking-[0.16em] text-ink-ivory backdrop-blur-sm transition-colors hover:border-ornament-gold hover:bg-background/50"
                >
                  Explorar o universo
                </Link>
              </div>
            </PageTransition>
          </div>
        </div>
      </section>

      {/* O que é Vermillion */}
      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-24 sm:px-6 md:grid-cols-[180px_1fr] md:gap-16 md:py-32">
        <Marginalia>A crônica</Marginalia>
        <div className="max-w-3xl">
          <p className="font-display text-[1.75rem] leading-[1.3] text-foreground md:text-[2.25rem]">
            Vermillion é uma crônica de interpretação por texto, jogada em um servidor de Discord, ambientada na
            Londres de 2027.
          </p>
          <div className="mt-8 grid gap-6 text-pretty text-ink-muted md:grid-cols-2 md:gap-10">
            <p>
              Usamos as regras de Vampiro: A Máscara, 5ª edição — mas a crônica em si é nossa: suas ruas, suas
              facções, suas intrigas e seus anoiteceres são obra de quem narra e joga aqui.
            </p>
            <p>
              Este site é o arquivo oficial da crônica: onde cada jogador cria seu personagem, acompanha sua Ficha
              Viva através da história, e onde o Conselho de narradores revisa e aprova cada novo nome antes que
              ele entre para a galeria dos condenados.
            </p>
          </div>
        </div>
      </section>

      {/* O Cenário — registro das facções */}
      <section id="cenario" className="relative scroll-mt-16 overflow-hidden border-y border-border/50 bg-surface-ebony/40">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 50% 60% at 15% 20%, color-mix(in oklab, var(--accent-crimson-deep) 16%, transparent), transparent 70%)",
          }}
        />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-24 sm:px-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-20 md:py-32">
          <div className="md:sticky md:top-28 md:self-start">
            <span className="marginalia">O cenário</span>
            <h2 className="mt-4 font-display text-5xl leading-none font-medium text-foreground md:text-7xl">
              Londres,
              <br />
              <span className="tabular text-ornament-gold">2027</span>
            </h2>
            <p className="mt-6 max-w-sm text-pretty text-lg text-ink-muted">
              Uma cidade que aprendeu a temer a própria sombra — e a viver dentro dela mesmo assim.
            </p>
          </div>

          <ol className="border-t border-border/60">
            {FACTIONS.map((faction) => (
              <li
                key={faction.title}
                className="grid gap-3 border-b border-border/60 py-8 sm:grid-cols-[1fr_auto] sm:gap-x-8"
              >
                <h3 className="font-display text-2xl text-foreground md:text-3xl">{faction.title}</h3>
                <span className="marginalia self-center text-ink-muted sm:order-none sm:text-right">
                  {faction.standing}
                </span>
                <p className="text-pretty text-[0.95rem] leading-relaxed text-ink-muted sm:col-span-2">
                  {faction.body}
                </p>
              </li>
            ))}
          </ol>
        </div>

        {/* A Máscara — síntese do cenário, tratada como citação emoldurada */}
        <div className="relative mx-auto max-w-6xl px-4 pb-24 sm:px-6 md:pb-32">
          <figure className="relative mx-auto max-w-4xl px-6 py-12 md:px-16 md:py-16">
            <OrnateFrame size="lg" />
            <figcaption className="text-center">
              <span className="marginalia">A Máscara</span>
            </figcaption>
            <blockquote className="mt-6 text-center font-display text-xl leading-[1.55] text-ink-ivory/90 md:text-2xl">
              {MASQUERADE_TEXT}
            </blockquote>
          </figure>
        </div>
      </section>

      {/* Sobre Vampiro: A Máscara */}
      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-24 sm:px-6 md:grid-cols-[180px_1fr] md:gap-16 md:py-32">
        <Marginalia>O sistema</Marginalia>
        <div className="grid max-w-4xl gap-8 md:grid-cols-[1fr_1.2fr] md:gap-12">
          <h2 className="font-display text-4xl leading-tight font-medium text-foreground md:text-5xl">
            Vampiro: A Máscara
          </h2>
          <div className="space-y-5 text-pretty text-ink-muted">
            <p>
              Vampiro: A Máscara é um RPG de horror pessoal e político: jogadores interpretam vampiros que lutam
              contra a própria Fome e tentam preservar a Humanidade — ou o que sobrou dela — em meio a sociedades
              secretas, intrigas de poder e a ameaça constante de serem descobertos.
            </p>
            <p>
              Vermillion usa a 5ª edição do sistema para contar sua própria história. Nenhuma regra é reinventada
              aqui, mas também não reproduzimos o manual original — cada resumo de clã, Disciplina ou mérito usado
              no site tem sua fonte registrada.
            </p>
          </div>
        </div>
      </section>

      {/* Como o arquivo funciona — sequência real */}
      <section className="border-t border-border/50">
        <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 md:py-28">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="font-display text-3xl font-medium text-foreground md:text-4xl">Como o arquivo funciona</h2>
            <p className="max-w-sm text-sm text-ink-muted">
              Do primeiro nome à galeria pública, cada personagem passa pelas mesmas três etapas.
            </p>
          </div>
          <ol className="mt-12 grid gap-px overflow-hidden rounded-sm border border-border/60 bg-border/60 md:grid-cols-3">
            {ARCHIVE_STEPS.map((step) => (
              <li key={step.title} className="relative bg-background p-8 md:p-10">
                <span
                  aria-hidden="true"
                  className="block font-display text-6xl leading-none text-ornament-gold/35 md:text-7xl"
                >
                  {step.numeral}
                </span>
                <h3 className="mt-6 font-display text-2xl text-foreground">{step.title}</h3>
                <p className="mt-3 text-pretty text-sm leading-relaxed text-ink-muted">{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Convite para o Discord */}
      <section className="relative overflow-hidden border-t border-border/50">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 60% 80% at 50% 110%, color-mix(in oklab, var(--accent-crimson-deep) 38%, transparent), transparent 70%)",
          }}
        />
        <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-7 px-4 py-28 text-center sm:px-6 md:py-36">
          <span className="font-badge text-lg tracking-[0.04em] text-ornament-gold">@here</span>
          <h2 className="font-display text-4xl leading-tight font-medium text-foreground md:text-6xl">
            A crônica está aberta.
          </h2>
          <p className="max-w-xl text-pretty text-ink-muted">
            Vermillion é jogado em tempo real, em texto, dentro de um servidor de Discord — é lá que a história
            acontece de verdade. Este site é só o arquivo; a crônica é o Discord. Se você quer um lugar à mesa,
            comece por lá.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href={DISCORD_INVITE_URL}
              target="_blank"
              rel="noreferrer"
              className="hover-glow-cta inline-flex h-12 items-center justify-center rounded-sm bg-primary px-8 font-badge text-xs uppercase tracking-[0.16em] text-primary-foreground shadow-[inset_0_1px_0_0_rgba(230,221,209,0.14)]"
            >
              Entrar no Discord
            </a>
            <Link
              href="/cadastro"
              className="inline-flex h-12 items-center justify-center rounded-sm border border-border px-8 font-badge text-xs uppercase tracking-[0.16em] text-ink-muted transition-colors hover:border-ornament-gold/60 hover:text-foreground"
            >
              Criar meu personagem
            </Link>
          </div>
        </div>
      </section>

      {/* Sobre quem mantém o arquivo */}
      <section className="border-t border-border/50">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 px-4 py-16 text-center sm:flex-row sm:text-left">
          <WaxSeal size="sm" />
          <p className="text-pretty text-sm text-ink-muted">
            Vermillion é escrita e mantida por um grupo de narradores-desenvolvedores, como projeto de fã sem fins
            lucrativos. Nenhuma parte do material original de Vampiro: A Máscara é reproduzida integralmente,
            apenas resumos autorais, sempre com referência à fonte.
          </p>
        </div>
      </section>
    </GothicShell>
  );
}
