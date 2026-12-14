# Design System — Vermillion

> **Fonte normativa: [`DESIGN.md`](../DESIGN.md) na raiz do projeto.** Lá estão a direção
> ("Relicário de Prata e Sangue"), os tokens, a tipografia, as formas e os Do's/Don'ts. Este
> documento guarda as **regras de implementação** que o código cita por seção (§1–§8): contraste
> medido, acessibilidade, movimento e notas de componentes. A numeração das seções foi mantida
> para não quebrar as referências nos comentários do código.
>
> **Identidade atual (dezembro de 2026):** preto absoluto, prata em filete e filigrana,
> vermelho-sangue raro, Montserrat + Bodoni Moda itálico (+ Cinzel nos títulos de arquivo),
> fotografia noturna de Londres em tom carmesim.
> A identidade anterior (ouro `#B79A72`, marfim, Cormorant Garamond/Manrope, "dossiê de papel")
> está **aposentada**. Os registros dela ficam em [`docs/design/`](./design/), só como histórico.

## 1. Cor

Tokens em `src/app/globals.css` (`:root`). O painel do jogador (`.player-home`) sobrescreve
alguns em `src/app/app/dashboard.css`. Contraste WCAG calculado por script (fórmula de luminância
relativa), não estimado no olho:

| Token CSS | Valor | Papel | Contraste sobre `#000` |
|---|---|---|---|
| `--bg-obsidian` / `--background` | `#000` | Campo de tudo | — |
| `--surface-ebony` | `#0d0d0d` | Campo de formulário, superfície plana | — |
| `--surface-wine` | `#3d000d` | Superfície elevada, popover, degradê interno | — |
| `--ink-ivory` / `--foreground` | `#fff` | Texto principal | 21:1 |
| `--ink-muted` | `#a6a6a6` | Texto secundário | 8,63:1 |
| `--silver` (= `--ornament-gold`, `--ring`) | `#c0c0c0` | Filetes, bordas, foco, flor-de-lis | 11,54:1 |
| `--accent-crimson-deep` (= `--primary`) | `#780014` | **Preenchimento** de botão primário e barras | 1,81:1, **nunca como texto** |
| `--red` | `#cf3549` | Acento vivo: página atual, ênfase, ícones | 4,26:1, **só texto ≥ 24px, ícone ou linha** |
| `--red` em `.player-home` | `#ec2337` | Acento vivo do Início | 4,86:1, AA em texto normal |
| `--accent-crimson-bright` (= `--destructive`) | `#d85868` | Erro e alerta em texto | 5,52:1, AA |

Texto branco sobre `#780014` tem 11,61:1, e sobre o hover `#50000d` tem 15,59:1.

**Nomes legados:** `--ornament-gold*` e as utilidades `*-ornament-gold` **são prata**. O nome
ficou por compatibilidade com os componentes shadcn e com o código já escrito. Não existe mais ouro
na paleta.

**Moderação do vermelho** ("A Regra do Sangue Raro", DESIGN.md › Colors): fora o botão
primário, no máximo um acento vermelho por bloco.

**Estados:** foco visível sempre com contorno de 2px branco/prata e offset, nunca só troca de
cor. Erro de formulário usa ícone, `--accent-crimson-bright`, texto e `aria-invalid`, nunca só a
cor da borda.

## 2. Tipografia

Carregadas via `next/font` (self-hosted). As duas primeiras vêm de `src/app/layout.tsx`:

- **Montserrat** (`--dashboard-sans`, também `--font-sans`/`--font-display`): toda a interface,
  títulos de seção em caixa-alta espaçada e corpo de texto.
- **Bodoni Moda itálico** (`--dashboard-italic`): voz da crônica. Frases de abertura, citações,
  `.narrative`, `blockquote`, `.font-display.italic`.
- **Cinzel**: só títulos de arquivo, importada pela própria página (Códice, Acervo, ficha, NPCs,
  Locais, Comunicações).

Escalas e papéis em DESIGN.md › Typography. Variáveis de escala em `dashboard.css`: `--label`,
`--control-size`, `--section-size`, `--section-spacing`.

## 3. Espaço, borda e ornamento

- **Moldura de relicário** `.silver-frame`: borda de 1px `#aaa`, raio `0.9rem`, filigrana de
  canto por `border-image: url("/dashboard/corner.svg") 30`. É a forma padrão de painel.
- **Divisor** `[data-divider]` (com `/dashboard/lis.svg`) para separar seções. O antigo
  `LoreDivider` continua válido onde já existe.
- **`WaxSeal`** e **`OrnateFrame`** ficam reservados a momentos de peso (aprovação, publicação,
  dossiê de clã), nunca como decoração recorrente.
- Larguras: `.folio` `min(92%, 1040px)`, cabeçalho `min(90%, 1200px)`.

## 4. Tratamento de arquivo sem virar pastiche

- Uma etiqueta de status por cartão (`StatusBadge` pendurada na borda), nunca selos empilhados.
- Nunca textura ou fotografia animada atrás de corpo de texto sem véu escuro. A atmosfera fica em
  `PageBackdrop`, `BloodMist`, `NightAir`, `EmberField` e `FogDrift`, sempre atrás do conteúdo.
- Retratos: retângulo 4:5 com filigrana de canto. Brasões em medalhão oval de prata.

## 5. Movimento

- Curvas em `:root`: `--ease-out` (entrada), `--ease-in-out` (deslocamento), `--ease-drawer`,
  `--ease-reveal` e `--ease-extinguish` (transição de página).
- Estados e componentes: 150–420ms. Controles pressionáveis escalam para 0,97.
- **Transição entre páginas** (`RouteReveal`, layout raiz): a cena antiga se apaga em 180ms e a
  nova emerge do escuro em 480ms, depois de 130ms (foco, luz e por fim o carmesim). Cabeçalho
  (`view-transition-name: site-header`), áudio (`ambient-audio`) e cursor ficam fora da captura.
  Só anima quando o pathname muda. Voltar/avançar e o 2º passo de redirects usam um caminho de
  reserva só com opacidade. **Rotas novas não precisam (e não devem) criar transição própria.**
- `prefers-reduced-motion: reduce`: a regra global de `globals.css` reduz animações e transições
  a ~0. A transição de página vira uma troca de opacidade curta. Atmosfera (`EmberField`,
  `FogDrift`, névoa, parallax) não monta ou fica estática. O hook central é `useReducedMotion`
  (`src/hooks/use-reduced-motion.ts`); não espalhe checagens de `matchMedia`.
- Proibido: scroll-jacking, splash screen, vídeo de fundo, mais de uma camada de parallax por
  seção.

## 6. Componentes — notas de implementação

- `DotsInput`: navegável por teclado (setas, Home/End), `role="slider"` com
  `aria-valuenow/min/max`.
- `StatusBadge`: estado sempre por texto + ícone + cor, nunca só cor.
- `CharacterCard`/`CharacterRoster`: grade mobile-first (1 → 2 → 3 colunas). O skeleton
  (`PageSkeleton`) tem a mesma geometria do cartão real.
- `GothicShell`: casco de toda página (cabeçalho, fundo e rodapé legal Dark Pack). Não crie
  layouts paralelos.

## 7. Tokens Tailwind

Tailwind v4 CSS-first: tudo em `globals.css` (`@theme inline` + `:root`), sem
`tailwind.config.ts`. Utilidades como `bg-surface-ebony`, `text-ink-muted`,
`border-ornament-gold` (prata) e `bg-primary` (sangue) mapeiam para os tokens da §1.

## 8. Histórico de identidade

- **Nov/2026 (Fase B):** "gótico contemporâneo de luxo", com ouro antigo, marfim, Cormorant
  Garamond, Manrope e Cinzel. **Aposentada.**
- **11/12/2026:** passagem com blackletter, respingos de sangue e brilho vermelho nos títulos,
  **revertida no mesmo dia** por ser exagerada. Não reintroduzir.
- **Dez/2026:** redesign do painel do jogador (fotografia, morcegos, névoa vermelha) que se
  expandiu para todo o site e virou a identidade atual, o **Relicário de Prata e Sangue**
  (DESIGN.md).
- Registros antigos: [`design/redesign-plan.md`](./design/redesign-plan.md) e
  [`design/vermillion-design-dna.json`](./design/vermillion-design-dna.json), apenas como
  histórico.
