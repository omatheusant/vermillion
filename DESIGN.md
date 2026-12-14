---
name: Vermillion
description: Arquivo digital de uma crônica de Vampiro — A Máscara na Londres de 2027. Prata trabalhada e sangue vivo sobre o preto absoluto.
colors:
  void-black: "#000000"
  onyx-surface: "#0d0d0d"
  wine-shadow: "#3d000d"
  ember-hover: "#50000d"
  blood: "#780014"
  vermillion-red: "#cf3549"
  vermillion-red-home: "#ec2337"
  wound-pink: "#d85868"
  silver: "#c0c0c0"
  silver-frame: "#aaaaaa"
  ash-grey: "#a6a6a6"
  iron-grey: "#666666"
  bone-white: "#ffffff"
typography:
  display:
    fontFamily: "Bodoni Moda, serif"
    fontSize: "clamp(1.5rem, 1.94vw, 2.05rem)"
    fontWeight: 400
    lineHeight: 1.35
  engraved:
    fontFamily: "Cinzel, serif"
    fontSize: "clamp(1.9rem, 2.6vw, 2.65rem)"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0.04em"
  headline:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "1.43em"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "0.065em"
  body:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "clamp(0.8125rem, 0.92vw, 0.9375rem)"
    fontWeight: 400
    lineHeight: 1.5
  narrative:
    fontFamily: "Bodoni Moda, serif"
    fontSize: "clamp(1.1rem, 1.42vw, 1.4rem)"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "clamp(0.75rem, 0.81vw, 0.875rem)"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0.025em"
rounded:
  hairline: "4px"
  control: "0.35rem"
  frame: "0.9rem"
  round: "999px"
components:
  button-primary:
    backgroundColor: "{colors.blood}"
    textColor: "{colors.bone-white}"
    rounded: "{rounded.hairline}"
    padding: "0.75rem 1.5rem"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.bone-white}"
    rounded: "{rounded.control}"
    padding: "0.55rem 0.85rem"
  button-outline-hover:
    backgroundColor: "{colors.ember-hover}"
    textColor: "{colors.bone-white}"
  input:
    backgroundColor: "{colors.onyx-surface}"
    textColor: "{colors.bone-white}"
    rounded: "{rounded.control}"
    padding: "0.6rem 0.75rem"
  silver-frame:
    backgroundColor: "#000000ee"
    textColor: "{colors.bone-white}"
    rounded: "{rounded.frame}"
    padding: "clamp(1.1rem, 2vw, 1.65rem)"
  nav-link:
    textColor: "{colors.bone-white}"
    typography: "{typography.label}"
  status-badge:
    backgroundColor: "{colors.void-black}"
    textColor: "{colors.bone-white}"
    typography: "{typography.label}"
    rounded: "{rounded.hairline}"
---

# Design System: Vermillion

> Guia de identidade para pessoas e IAs que vão criar ou alterar telas do Vermillion.
> **Este arquivo é a fonte normativa.** `docs/DESIGN_SYSTEM.md` traz as regras de implementação
> (acessibilidade, movimento, componentes React) e aponta para cá. Tokens vivem em
> `src/app/globals.css` (`:root`) e `src/app/app/dashboard.css`; se o código e este arquivo
> divergirem, o código renderizado é a verdade e este arquivo deve ser corrigido.
>
> A identidade antiga (ouro `#B79A72`, Cormorant Garamond/Manrope, papel de dossiê) foi
> **substituída em dezembro de 2026**. Ela está arquivada em `docs/design/` só como histórico.
> Nunca a reintroduza.

## Overview

**Creative North Star: "Relicário de Prata e Sangue"**

Cada tela do Vermillion é um relicário: uma joia gótica em prata trabalhada que guarda algo
precioso (uma fotografia noturna de Londres, a ficha de um personagem, um trecho da crônica)
sobre um fundo de preto absoluto. A prata é a ourivesaria: filetes finos, cantos em filigrana e
a flor-de-lis que separa as seções. O sangue é a única cor viva. Aparece pouco e de propósito:
numa palavra em itálico, no sublinhado da página atual, numa barra de progresso ou na névoa que
sobe do rodapé da cena. O resto é escuridão, e é ela que dá o luxo.

O tom é de cinema noturno, não de painel. As páginas abrem sobre fotografias escuras tingidas de
carmesim (rostos, Big Ben, arcadas góticas, fumaça vermelha), cobertas por véus de degradê
preto que deixam o texto legível. A interface é a moldura e o letreiro do filme: caixa-alta
espaçada em Montserrat para tudo o que se opera, Bodoni Moda itálico para tudo o que se lê
como voz da crônica. A densidade é baixa nas vitrines (Início, Códice, perfis públicos) e média
nas telas de trabalho (Conselho, criação de personagem, Comunicações), mas a moldura de prata e o
preto valem para as duas.

Rejeições confirmadas: painel SaaS genérico, gradiente colorido, vidro fosco decorativo, cantos
muito arredondados de app de consumo, ouro e marfim (identidade antiga), blackletter e respingos
de sangue gráficos (testados e recusados por serem exagerados), textura de papel atrás do texto.

**Key Characteristics:**
- Preto absoluto (`#000`) como campo, nunca cinza-escuro "de tema escuro".
- Prata em filete de 1px e filigrana de canto (`/dashboard/corner.svg`), nunca bloco cheio.
- Flor-de-lis (`/dashboard/lis.svg`) entre filetes prateados como divisor de seção.
- Vermelho raro e vivo: no máximo um acento por bloco, fora botões primários.
- Fotografia noturna em tom carmesim como atmosfera de página, sob véu preto.
- Dupla tipográfica: Montserrat caixa-alta espaçada (interface) + Bodoni Moda itálico (voz).
- Névoa vermelha, brasas e morcegos como atmosfera lenta; nunca disputam atenção com o texto.

## Colors

Preto absoluto, prata e uma família estreita de vermelhos-sangue. Nenhum azul, verde ou ouro.

### Primary
- **Sangue** (`blood`): preenchimento de botão primário ("Iniciar o Abraço", "Entrar na noite"),
  barras e trilhas de estado. Como superfície, sempre com texto branco por cima (11,6:1). Nunca
  como cor de texto: tem 1,8:1 sobre o preto.
- **Vermelho Vermillion** (`vermillion-red`, token `--red`): o acento vivo. Sublinhado de 3px da
  página atual na navegação, palavra de ênfase em itálico ("A *noite* continua…"), ícones de
  ação, filetes de brilho no topo e na base das molduras. Tem 4,26:1 sobre o preto, então só
  serve para texto grande (≥ 24px, ou ≥ 18,66px em negrito), ícone ou linha. Nunca em texto
  corrido pequeno.
- **Vermelho do Início** (`vermillion-red-home`): o mesmo papel, um tom mais quente, usado só no
  painel do jogador (`.player-home`, sobrescreve `--red`). Tem 4,86:1 sobre o preto e pode ir em
  texto normal.

### Secondary
- **Prata** (`silver`, token `--silver`): a ourivesaria. Filetes, bordas de controle, o "V"
  do logotipo, foco visível, divisores com flor-de-lis. Tem 11,5:1 sobre o preto e é seguro
  também como texto.
- **Prata de moldura** (`silver-frame`): borda de 1px das molduras `.silver-frame`, mais fria e
  discreta que a prata de destaque.

### Tertiary
- **Sombra de vinho** (`wine-shadow`): superfícies elevadas (popover, menu lateral, selo) e o
  fundo de degradês internos de cartão, como `linear-gradient(135deg, #000e, #240000eb, #070000)`.
- **Brasa** (`ember-hover`): fundo de hover e de estado pressionado (`aria-pressed`) de botões
  contornados.
- **Ferida** (`wound-pink`): erro de formulário e alerta sobre fundo escuro (5,5:1). É o único
  vermelho permitido em texto pequeno de estado, sempre com ícone e mensagem.

### Neutral
- **Vazio** (`void-black`): fundo de tudo, inclusive `html` e a transição entre páginas.
- **Ônix** (`onyx-surface`): campo de formulário e superfície de cartão plano.
- **Osso** (`bone-white`): texto principal e títulos.
- **Cinza-cinza** (`ash-grey`, token `--ink-muted`): texto secundário, metadados e legendas
  (8,6:1).
- **Ferro** (`iron-grey`): borda de campo de formulário em repouso (3,66:1, aceitável só como
  borda).

> **Nomes legados de token.** Por compatibilidade com os componentes shadcn, o CSS ainda usa
> `--ornament-gold` e `--ornament-gold-soft`, que **valem prata** (`var(--silver)`), e
> `--accent-crimson-deep`/`--accent-crimson-bright`, que valem sangue e ferida. Em código novo,
> prefira `--silver`, `--red` e as utilidades `ornament-gold`/`accent-crimson-*` sabendo que são
> prata e vermelho. Nunca crie um token "gold" de verdade.

### Named Rules
**A Regra do Sangue Raro.** Fora o botão primário, cada bloco (cartão, painel, cena) tem no
máximo um acento vermelho: o sublinhado ativo, *ou* a palavra em itálico, *ou* a barra de
progresso, *ou* o brilho da moldura. Se dois acentos disputam o mesmo bloco, um deles vira prata.

**A Regra do Preto Absoluto.** O campo é `#000`. Superfícies se distinguem por moldura de prata
e degradê interno de vinho, não por cinzas claros. Uma tela que "acinzenta" perdeu a identidade.

**A Regra da Prata em Filete.** Prata é linha (1px), filigrana de canto ou glifo. Nunca
preenchimento de botão, nunca fundo de bloco, nunca texto em negrito chamativo.

## Typography

**Display/Voz:** Bodoni Moda itálico (`--dashboard-italic`, via `next/font`), fallback `serif`
**Interface/Corpo:** Montserrat (`--dashboard-sans`, via `next/font`), fallback `sans-serif`
**Gravado:** Cinzel (carregado por página: Códice, Acervo, ficha, NPCs, Locais, Comunicações)

**Character:** Montserrat em caixa-alta espaçada é o letreiro de cinema e a placa de bronze:
limpa, fria, operável. Bodoni Moda itálico é a voz da crônica, quase manuscrita, e carrega toda
frase que se lê como narração. Cinzel é a inscrição entalhada em títulos de arquivo (O Códice,
nomes de clãs, títulos do Acervo).

### Hierarchy
- **Display** (Bodoni Moda itálico 400, `clamp(1.5rem, 1.94vw, 2.05rem)`, 1,35): frases de
  abertura e boas-vindas ("A eternidade tem um preço.", "A noite continua onde você parou.").
  No hero da landing cresce até ~3rem. Sempre `text-wrap: balance`.
- **Gravado** (Cinzel 500, `clamp(1.9rem, 2.6vw, 2.65rem)`, 1,2): títulos de páginas de arquivo
  e dossiês (O Códice, nome de NPC, título de volume do Acervo).
- **Headline** (Montserrat 400, caixa-alta, `1.43em`, tracking `0.065em`): títulos de seção
  ("SEUS PERSONAGENS", "VÍNCULOS", "LEIS DA NOITE"), centralizados entre filetes quando abrem
  uma página.
- **Body** (Montserrat 400, `clamp(0.8125rem, 0.92vw, 0.9375rem)`, 1,5): todo texto de
  interface e formulário. Medida de leitura de 65–75ch em blocos longos.
- **Narrativa** (Bodoni Moda itálico 400, `clamp(1.1rem, 1.42vw, 1.4rem)`, 1,5): citações, Leis
  da Noite, legendas poéticas ("Londres, 2027. A cidade dorme; o arquivo, não."), estados vazios
  com voz ("Nenhum vínculo registrado pelo Conselho.").
- **Label** (Montserrat 500, caixa-alta, `clamp(0.75rem, 0.81vw, 0.875rem)`, tracking
  `0.025em`, até `0.14em` em botões de hero): navegação, botões, insígnias, cabeçalhos de
  métricas.

### Named Rules
**A Regra das Duas Vozes.** Se a frase é operada (botão, rótulo, menu, campo), é Montserrat. Se
a frase é lida como a crônica falando, é Bodoni Moda itálico. Nunca o contrário, e nunca uma
terceira fonte de corpo.

**A Regra do Peso Leve.** Títulos ficam em peso 400–500. Hierarquia vem de tamanho, caixa-alta e
espaçamento, não de negrito pesado. Números de métrica podem crescer (`2.48em`, peso 450).

## Layout

Composição centrada e simétrica, com eixo vertical marcado pela flor-de-lis do cabeçalho.

- **Cabeçalho fixo** (`--header-height: clamp(3.5rem, 3.7vw, 4rem)`), conteúdo em
  `min(90%, 1200px)`: logotipo (cripta "V" com ankh) + "VERMILLION" separados por filete
  branco, navegação centralizada em caixa-alta, ação de conta à direita em botão contornado.
  Um filete prateado com flor-de-lis central (`[data-divider]`) "pendura" do cabeçalho.
- **Folha de conteúdo**: `.folio` em `min(92%, 1040px)`; o painel do jogador usa
  `min(68%, 1040px)`; vitrines como o Códice chegam a ~1240px com abas.
- **Ritmo**: título de página centralizado → divisor com flor-de-lis → conteúdo. Mais espaço
  acima de um título do que abaixo dele. Grades de cartões com `gap` de
  `clamp(1.1rem, 1.65vw, 1.85rem)`.
- **Fundo de página**: cada rota tem uma arte fixa (`PageBackdrop`, `src/lib/page-backdrops.ts`)
  sob um véu de degradê preto: mais leve nas vitrines (`showcase`) e mais denso nas telas de
  trabalho (`work`). No Início, a fotografia fica presa à esquerda e se dissolve no preto.
- **Responsivo**: breakpoints padrão do Tailwind (640/768/1024/1280px). Abaixo de `lg`, a
  navegação vai para um painel lateral (`Sheet`, menu com `data-dashboard-menu`); grades de 2 e 3
  colunas caem para 1. Nada de rolagem horizontal; textos longos usam
  `overflow-wrap: anywhere`.

## Elevation & Depth

Profundidade por **luz e moldura**, não por sombra projetada. O sistema é plano sobre o preto e
cria camadas com: (1) a moldura de prata e sua filigrana de canto; (2) degradês internos de
vinho que sugerem brilho vindo de dentro do relicário; (3) brilhos vermelhos difusos
(`radial-gradient` de sangue a transparente) atrás de cartões e no topo e base das molduras;
(4) a fotografia de fundo e a névoa vermelha, que ficam sempre atrás e são sempre lentas.

### Shadow Vocabulary
- **Brilho de CTA** (`box-shadow: 0 6px 20px -4px color-mix(in oklab, var(--accent-crimson-bright) 70%, transparent)`):
  hover do botão primário, como sangue acendendo.
- **Elevação de cartão clicável** (`box-shadow: 0 10px 28px -16px color-mix(in oklab, var(--accent-crimson-deep) 65%, transparent)` + `translateY(-2px)`):
  hover de cartões de galeria e grimório. Só em elementos de fato interativos.

### Named Rules
**A Regra da Luz Interna.** Um bloco elevado brilha por dentro (degradê de vinho, filete
vermelho difuso), nunca flutua com sombra cinza. Sombra só aparece como resposta a hover.

## Shapes

- **Moldura de relicário** (`.silver-frame`): borda de 1px prata-fria, raio de `0.9rem`, fundo
  quase preto e filigrana de canto por `border-image` (`/dashboard/corner.svg`). É a forma
  assinatura do produto.
- **Controles** (campos, botões contornados): raio de `0.35rem`. Botões de hero e de
  formulário de autenticação são retos ou quase retos (raio base de `4px`).
- **Retratos**: retângulo 4:5 com a mesma filigrana de canto; brasões em medalhão oval de prata.
- **Avatar**: círculo com anel prateado ou vermelho.
- **Divisores**: filete de 1px com degradê transparente → prata → branco, espelhado em torno da
  flor-de-lis.
- **Linhas verticais de separação** em colunas internas: `border-image` em degradê
  transparente → prata → transparente.

## Components

### Buttons
- **Shape:** quase reto (4px) nos CTAs grandes; `0.35rem` nos botões de ferramenta.
- **Primary:** fundo sangue, texto branco, caixa-alta espaçada (`0.14em` no hero), padding
  generoso. Hover acende o brilho de CTA e mistura o fundo em direção ao vermelho vivo.
- **Outline / Secondary:** transparente, borda prata, texto branco ou prata. Hover: fundo
  brasa (`#50000d`) e borda prata cheia. Botão de conta no cabeçalho ("SAIR", "ENTRAR") segue
  este padrão sobre `#000b`.
- **Focus:** contorno branco de 2px com offset de 3–4px. Nunca só troca de cor.
- **Press:** `translate-y-px` ou escala 0,97, curto.

### Cards / Containers
- **Corner Style:** `0.9rem` com filigrana de prata nos quatro cantos.
- **Background:** `#000e`, ou degradê `linear-gradient(145deg, #180005cc, #000 45%, #0d0d0d)`
  em painéis de leitura; cartões de personagem com degradê diagonal preto → vinho.
- **Shadow Strategy:** nenhuma em repouso (ver Elevation & Depth).
- **Border:** 1px prata-fria; no hover de cartão clicável, a borda vira vermelha.
- **Internal Padding:** `clamp(1rem, 1.35vw, 1.65rem)`.

### Inputs / Fields
- **Style:** fundo ônix, borda ferro de 1px, raio de `0.35rem`, texto branco, rótulo em
  caixa-alta pequeno acima do campo. Placeholder em cinza-cinza.
- **Focus:** borda clareia para prata, anel de prata discreto.
- **Error:** ícone + mensagem em ferida (`#d85868`) + `aria-invalid`; nunca só a borda.
- **Disabled:** opacidade 0,55, cursor padrão.

### Navigation
- **Desktop:** links em caixa-alta (`--control-size`), branco, espaçamento
  `clamp(1rem, 1.95vw, 2.2rem)`. A página atual recebe sublinhado vermelho de 3px que cresce
  como `background-size`.
- **Mobile:** painel lateral à direita com wordmark, filete e lista em fonte de display;
  item ativo em branco, demais em cinza-cinza.
- **Abas do Códice:** ícone de linha + rótulo, sublinhado vermelho na aba ativa.

### Status Badge
Etiqueta retangular com borda prata, fundo preto, ícone de linha + texto em caixa-alta
("APROVADO"). Pendurada na borda superior do cartão. Estado sempre por texto + ícone, nunca só
por cor.

### Flor-de-lis Divider (signature)
`[data-divider]`: dois filetes espelhados com a flor-de-lis prateada ao centro. Abre páginas,
separa seções e pende do cabeçalho. É o "fecho" do relicário: use para separar capítulos, não
para enfeitar cada parágrafo.

### Atmosphere (signature)
- **Fotografia de página** (`PageBackdrop`): arte noturna tingida de carmesim, sempre sob véu.
- **Névoa vermelha** (`BloodMist`, filamentos animados) e **ar da noite** (`NightAir`): sobem
  pelo rodapé e pelas bordas, devagar (dezenas de segundos por ciclo).
- **Brasas** (`EmberField`) e **neblina** (`FogDrift`) nos heróis e no painel de autenticação.
- **Morcegos**: animados individualmente, raros e pequenos, nunca sobre texto.
- **Música ambiente** (`AmbientAudio`) e **cursor animado** (`AnimatedCursor`): persistentes no
  layout raiz.

Toda atmosfera desliga ou congela sob `prefers-reduced-motion` e nunca fica atrás de corpo de
texto sem véu.

### Route Reveal (signature motion)
Transição entre páginas (`src/components/vermillion/route-reveal.tsx`, keyframes `vt-*` em
`globals.css`): a cena que sai **se apaga como vela** (escurece, perde a cor e desfoca em
180ms, `cubic-bezier(0.4, 0, 1, 1)`). A cena que chega **emerge do escuro** depois de 130ms,
em 480ms com `cubic-bezier(0.16, 1, 0.3, 1)`: foco primeiro, luz em seguida, e o carmesim
satura por último. Cabeçalho, música e cursor não participam: continuam vivos e parados. Cascos de seção que
persistem entre rotas (cabeçalho e abas do Códice, topo do Darkgram, menu do Conselho) usam
`view-transition-class: vt-persist`: ficam parados quando existem nas duas páginas e só entram
ou saem com a cena quando a navegação muda de seção. Um casco persistente novo deve receber o
mesmo tratamento. Só
anima quando o *pathname* muda (refresh e troca de `?query` não). Voltar/avançar do navegador
usam um caminho de reserva só com opacidade. Sob movimento reduzido vira uma troca de opacidade
de ~260ms, sem desfoque nem deslocamento.

## Do's and Don'ts

### Do:
- **Do** usar `#000` como campo e moldura de prata de 1px com filigrana de canto para agrupar.
- **Do** separar seções com o divisor de flor-de-lis e centralizar títulos de página.
- **Do** escrever títulos de seção em Montserrat caixa-alta com tracking de `0.025–0.065em`, e
  frases de voz em Bodoni Moda itálico.
- **Do** reservar o vermelho para um acento por bloco: página atual, palavra de ênfase, barra de
  estado ou CTA.
- **Do** usar vermelho Vermillion (`#cf3549`) só em texto ≥ 24px, ícones e linhas; para texto de
  erro pequeno use ferida (`#d85868`).
- **Do** dar a toda rota nova uma arte de fundo (ou o fallback `geral`) sob véu preto.
- **Do** manter foco visível branco de 2px com offset em todo controle.
- **Do** registrar arte nova em `public/` com fotografia noturna em tom carmesim, nunca
  ilustração plana ou ícone colorido.

### Don't:
- **Don't** reintroduzir ouro, marfim, Cormorant Garamond, Manrope ou textura de papel: são a
  identidade antiga.
- **Don't** usar cinza-escuro como fundo de página, gradiente colorido em texto ou vidro fosco
  decorativo.
- **Don't** usar sangue (`#780014`) como cor de texto sobre preto (1,8:1).
- **Don't** empilhar mais de um acento vermelho no mesmo cartão, nem vermelho em texto corrido.
- **Don't** usar blackletter, respingos de sangue gráficos ou brilho vermelho em títulos
  (testados em 11/12/2026 e recusados como exagerados).
- **Don't** arredondar cartões além de `0.9rem` nem usar sombras cinzas projetadas.
- **Don't** colocar atmosfera animada (névoa, brasas, morcegos) atrás de corpo de texto sem véu,
  nem deixá-la animar sob `prefers-reduced-motion`.
- **Don't** criar transições de página próprias em rotas novas: o `RouteReveal` do layout raiz
  já cobre todas.
- **Don't** usar kicker/eyebrow acima de títulos nem numeração decorativa de seções.
