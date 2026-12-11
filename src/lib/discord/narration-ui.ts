/**
 * Mensagens, botões e formulários do bot de narração — funções puras
 * (sem rede, sem banco) para poderem ser testadas isoladamente.
 *
 * O estado da escolha (NPC/cenário/páginas) viaja dentro dos custom_ids
 * dos componentes da mensagem efêmera, então não existe "rascunho" no
 * banco: cada clique re-renderiza a mensagem a partir desse estado.
 */
import {
  ButtonStyle,
  ComponentType,
  type DiscordMessage,
  type Embed,
  type MessageComponent,
  type MessagePayload,
  type ModalSubmitComponent,
  type SelectOption,
} from "./types";

/** Limite do Discord: 25 opções por menu de seleção. */
export const SELECT_PAGE_SIZE = 25;
export const REASON_MAX_LENGTH = 1000;
export const NO_NPC_VALUE = "-";
const UNSET = "-";

const COLOR_CRIMSON = 0x7a1020;
const COLOR_GOLD = 0xb08d57;

export interface CatalogItem {
  id: string;
  name: string;
  description: string | null;
}

export interface SelectionState {
  npcPage: number;
  scenePage: number;
  /** null = sem NPC (narração solo). */
  npcId: string | null;
  sceneId: string | null;
}

export const INITIAL_SELECTION: SelectionState = { npcPage: 0, scenePage: 0, npcId: null, sceneId: null };

// ---------------------------------------------------------------
// custom_id
// ---------------------------------------------------------------

export const CUSTOM_ID_START = "start";

export type SelectionAction =
  | "npc"
  | "scene"
  | "npc-"
  | "npc+"
  | "scene-"
  | "scene+"
  | "npc?"
  | "scene?"
  | "view"
  | "go";

export type SearchTarget = "npc" | "scene";

export type ParsedCustomId =
  | { kind: "start" }
  | { kind: "selection"; action: SelectionAction; state: SelectionState }
  | { kind: "search"; target: SearchTarget; state: SelectionState }
  | { kind: "modal"; npcId: string | null; sceneId: string }
  | { kind: "claim"; ticketId: string }
  | { kind: "close"; ticketId: string }
  | { kind: "close-confirm"; ticketId: string }
  | { kind: "unknown" };

const SELECTION_ACTIONS: readonly SelectionAction[] = [
  "npc",
  "scene",
  "npc-",
  "npc+",
  "scene-",
  "scene+",
  "npc?",
  "scene?",
  "view",
  "go",
];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function encodeId(id: string | null): string {
  return id ?? UNSET;
}

function decodeId(raw: string | undefined): string | null | undefined {
  if (raw === UNSET) return null;
  if (raw && UUID_RE.test(raw)) return raw;
  return undefined;
}

function encodeState(state: SelectionState): string {
  return [state.npcPage, state.scenePage, encodeId(state.npcId), encodeId(state.sceneId)].join(":");
}

/** Lê "npcPage:scenePage:npcId:sceneId" (4 partes). */
function decodeState(parts: string[]): SelectionState | null {
  if (parts.length !== 4) return null;
  const npcPage = Number(parts[0]);
  const scenePage = Number(parts[1]);
  const npcId = decodeId(parts[2]);
  const sceneId = decodeId(parts[3]);
  if (
    !Number.isInteger(npcPage) ||
    !Number.isInteger(scenePage) ||
    npcPage < 0 ||
    scenePage < 0 ||
    npcId === undefined ||
    sceneId === undefined
  ) {
    return null;
  }
  return { npcPage, scenePage, npcId, sceneId };
}

export function selectionCustomId(action: SelectionAction, state: SelectionState): string {
  return `sel:${action}:${encodeState(state)}`;
}

export function parseCustomId(customId: string): ParsedCustomId {
  if (customId === CUSTOM_ID_START) return { kind: "start" };

  const parts = customId.split(":");

  if (parts[0] === "sel" && parts.length === 6) {
    const action = parts[1] as SelectionAction;
    const state = decodeState(parts.slice(2));
    if (!SELECTION_ACTIONS.includes(action) || !state) return { kind: "unknown" };
    return { kind: "selection", action, state };
  }

  if (parts[0] === "srch" && parts.length === 6 && (parts[1] === "npc" || parts[1] === "scene")) {
    const state = decodeState(parts.slice(2));
    if (!state) return { kind: "unknown" };
    return { kind: "search", target: parts[1], state };
  }

  if (parts[0] === "mod" && parts.length === 3) {
    const npcId = decodeId(parts[1]);
    const sceneId = decodeId(parts[2]);
    if (npcId === undefined || !sceneId) return { kind: "unknown" };
    return { kind: "modal", npcId, sceneId };
  }

  if (parts[0] === "tk" && parts.length === 3 && UUID_RE.test(parts[2])) {
    const ticketId = parts[2];
    if (parts[1] === "claim") return { kind: "claim", ticketId };
    if (parts[1] === "close") return { kind: "close", ticketId };
    if (parts[1] === "closeok") return { kind: "close-confirm", ticketId };
  }

  return { kind: "unknown" };
}

/** Aplica um clique/seleção ao estado e devolve o novo estado. */
export function applySelection(state: SelectionState, action: SelectionAction, value?: string): SelectionState {
  switch (action) {
    case "npc":
      return { ...state, npcId: value && value !== NO_NPC_VALUE && UUID_RE.test(value) ? value : null };
    case "scene":
      return { ...state, sceneId: value && UUID_RE.test(value) ? value : state.sceneId };
    case "npc-":
      return { ...state, npcPage: Math.max(0, state.npcPage - 1) };
    case "npc+":
      return { ...state, npcPage: state.npcPage + 1 };
    case "scene-":
      return { ...state, scenePage: Math.max(0, state.scenePage - 1) };
    case "scene+":
      return { ...state, scenePage: state.scenePage + 1 };
    case "npc?":
    case "scene?":
    case "view":
    case "go":
      return state;
  }
}

// ---------------------------------------------------------------
// Busca
// ---------------------------------------------------------------

/** Minúsculas, sem acentos, sem aspas e com espaços normalizados. */
export function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[“”"'’‘]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Itens cujo nome (ou descrição) contém todas as palavras buscadas,
 * do mais relevante ao menos: nome começando pela busca, alguma palavra
 * do nome começando pela 1ª palavra buscada, nome contendo tudo, e por
 * fim só a descrição batendo. Empate mantém a ordem do catálogo.
 */
export function searchCatalog(items: CatalogItem[], query: string): CatalogItem[] {
  const q = normalizeSearch(query);
  if (!q) return [];
  const tokens = q.split(" ");

  const scored: { item: CatalogItem; score: number; index: number }[] = [];
  items.forEach((item, index) => {
    const name = normalizeSearch(item.name);
    const haystack = `${name} ${normalizeSearch(item.description ?? "")}`;
    if (!tokens.every((token) => haystack.includes(token))) return;

    const words = name.split(/[\s().,&-]+/).filter(Boolean);
    const score = name.startsWith(q)
      ? 0
      : words.some((word) => word.startsWith(tokens[0]))
        ? 1
        : tokens.every((token) => name.includes(token))
          ? 2
          : 3;
    scored.push({ item, score, index });
  });

  return scored.sort((a, b) => a.score - b.score || a.index - b.index).map((entry) => entry.item);
}

const SEARCH_NOUN: Record<SearchTarget, { one: string; many: string; button: string }> = {
  npc: { one: "NPC", many: "NPCs", button: "Buscar NPC" },
  scene: { one: "Cenário", many: "cenários", button: "Buscar cenário" },
};

/** Formulário (modal) de busca por nome. */
export function renderSearchModal(target: SearchTarget, state: SelectionState) {
  return {
    custom_id: `srch:${target}:${encodeState(state)}`,
    title: SEARCH_NOUN[target].button,
    components: [
      {
        type: ComponentType.ActionRow,
        components: [
          {
            type: ComponentType.TextInput,
            custom_id: "query",
            label: "Nome (ou parte dele)",
            style: 1,
            placeholder: target === "npc" ? "Ex.: Moretti, Toreador, Whitlock" : "Ex.: hotel, docks, Palazzi",
            min_length: 1,
            max_length: 100,
            required: true,
          },
        ],
      },
    ],
  };
}

// ---------------------------------------------------------------
// Menus
// ---------------------------------------------------------------

/** Ordem alfabética ignorando acentos e maiúsculas. */
export function sortByName<T extends { name: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => normalizeSearch(a.name).localeCompare(normalizeSearch(b.name), "pt-BR"));
}

export function paginate<T>(items: T[], page: number, pageSize = SELECT_PAGE_SIZE) {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(0, page), pageCount - 1);
  return { items: items.slice(current * pageSize, (current + 1) * pageSize), page: current, pageCount };
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

function toOption(item: CatalogItem, selectedId: string | null): SelectOption {
  return {
    label: truncate(item.name, 100),
    value: item.id,
    ...(item.description ? { description: truncate(item.description, 100) } : {}),
    ...(item.id === selectedId ? { default: true } : {}),
  };
}

function button(label: string, customId: string, options: { disabled?: boolean; emoji?: string } = {}): MessageComponent {
  return {
    type: ComponentType.Button,
    style: ButtonStyle.Secondary,
    label,
    custom_id: customId,
    ...(options.disabled ? { disabled: true } : {}),
    ...(options.emoji ? { emoji: { name: options.emoji } } : {}),
  };
}

// ---------------------------------------------------------------
// Mensagens
// ---------------------------------------------------------------

/** Conteúdo editável do embed do painel (#solicitar-narração). */
export interface PanelEmbedContent {
  title: string;
  description: string;
  /** #rrggbb */
  color: string;
  footer: string;
  buttonLabel: string;
}

/** Limites do Discord para cada campo. */
export const PANEL_EMBED_LIMITS = {
  title: 256,
  description: 4000,
  footer: 2048,
  buttonLabel: 80,
} as const;

export const DEFAULT_PANEL_EMBED: PanelEmbedContent = {
  title: "🩸 Solicitar narração",
  description: [
    "Quer viver uma cena conduzida por um narrador? Clique no botão abaixo e escolha:",
    "",
    "**• Cenário** — onde a cena acontece *(obrigatório)*",
    "**• NPC** — com quem você quer interagir *(opcional; deixe em branco para uma narração solo)*",
    "**• Motivo** — em poucas palavras, o que seu personagem busca",
    "",
    "Um canal privado será aberto só para você e a equipe de narração. Cada jogador pode ter **um pedido aberto por vez**.",
  ].join("\n"),
  color: "#7a1020",
  footer: "",
  buttonLabel: "Solicitar narração",
};

/** Campos salvos no banco (null = texto padrão) → conteúdo do embed. */
export function panelEmbedFromSettings(settings: {
  panel_embed_title: string | null;
  panel_embed_description: string | null;
  panel_embed_color: string | null;
  panel_embed_footer: string | null;
  panel_button_label: string | null;
} | null): PanelEmbedContent {
  return {
    title: settings?.panel_embed_title ?? DEFAULT_PANEL_EMBED.title,
    description: settings?.panel_embed_description ?? DEFAULT_PANEL_EMBED.description,
    color: settings?.panel_embed_color ?? DEFAULT_PANEL_EMBED.color,
    footer: settings?.panel_embed_footer ?? DEFAULT_PANEL_EMBED.footer,
    buttonLabel: settings?.panel_button_label ?? DEFAULT_PANEL_EMBED.buttonLabel,
  };
}

export function hexToColorInt(hex: string): number {
  const parsed = Number.parseInt(hex.replace(/^#/, ""), 16);
  return Number.isFinite(parsed) ? parsed : COLOR_CRIMSON;
}

/** Embed fixo do canal do painel, com o botão que inicia o pedido. */
export function renderPanelMessage(content: PanelEmbedContent = DEFAULT_PANEL_EMBED): MessagePayload {
  const embed: Embed = {
    color: hexToColorInt(content.color),
    ...(content.title.trim() ? { title: content.title.trim() } : {}),
    ...(content.description.trim() ? { description: content.description } : {}),
    ...(content.footer.trim() ? { footer: { text: content.footer.trim() } } : {}),
  };

  return {
    embeds: [embed],
    components: [
      {
        type: ComponentType.ActionRow,
        components: [
          {
            type: ComponentType.Button,
            style: ButtonStyle.Danger,
            label: content.buttonLabel.trim() || DEFAULT_PANEL_EMBED.buttonLabel,
            emoji: { name: "🕯️" },
            custom_id: CUSTOM_ID_START,
          },
        ],
      },
    ],
  };
}

export interface SelectionRenderOptions {
  /** Mostra os resultados de uma busca no menu do alvo, em vez da página normal. */
  search?: { target: SearchTarget; query: string };
  /** Leva a página de cada menu até o item escolhido (depois de uma seleção). */
  focusSelected?: boolean;
  /** Linha de aviso no topo (ex.: "NPC selecionado pela busca"). */
  notice?: string;
}

function pageContaining(entries: CatalogItem[], id: string, fallback: number): number {
  const index = entries.findIndex((entry) => entry.id === id);
  return index >= 0 ? Math.floor(index / SELECT_PAGE_SIZE) : fallback;
}

/**
 * Mensagem efêmera de escolha de NPC + cenário: um menu por lista, em
 * ordem alfabética, com páginas de 25 (limite do Discord por menu) e um
 * botão 🔍 de busca por nome em cada lista.
 * Linhas: menu NPC + botões NPC + menu cenário + botões cenário + Continuar.
 */
export function renderSelectionMessage(
  state: SelectionState,
  npcs: CatalogItem[],
  scenes: CatalogItem[],
  options: SelectionRenderOptions = {},
): MessagePayload {
  const sortedScenes = sortByName(scenes);
  const npcEntries: CatalogItem[] = [
    { id: NO_NPC_VALUE, name: "Sem NPC — narração solo", description: null },
    ...sortByName(npcs),
  ];

  const focused: SelectionState = options.focusSelected
    ? {
        ...state,
        npcPage: pageContaining(npcEntries, state.npcId ?? NO_NPC_VALUE, state.npcPage),
        scenePage: state.sceneId ? pageContaining(sortedScenes, state.sceneId, state.scenePage) : state.scenePage,
      }
    : state;

  const npcPage = paginate(npcEntries, focused.npcPage);
  const scenePage = paginate(sortedScenes, focused.scenePage);
  const normalized: SelectionState = { ...focused, npcPage: npcPage.page, scenePage: scenePage.page };

  const selectedNpc = state.npcId ? npcs.find((n) => n.id === state.npcId) : null;
  const selectedScene = state.sceneId ? scenes.find((s) => s.id === state.sceneId) : null;
  const notices: string[] = options.notice ? [options.notice] : [];

  function picker(target: SearchTarget): MessageComponent[] {
    const isNpc = target === "npc";
    const page = isNpc ? npcPage : scenePage;
    const selectedId = isNpc ? state.npcId : state.sceneId;
    const noun = SEARCH_NOUN[target];
    const selectAction: SelectionAction = isNpc ? "npc" : "scene";
    const searchAction: SelectionAction = isNpc ? "npc?" : "scene?";

    const search = options.search?.target === target ? options.search : null;
    const results = search ? searchCatalog(isNpc ? npcs : scenes, search.query) : [];

    if (search && results.length > 0) {
      const shown = results.slice(0, SELECT_PAGE_SIZE);
      if (results.length > shown.length) {
        notices.push(`Mostrando ${shown.length} de ${results.length} resultados para "${search.query}" — refine a busca.`);
      }
      return [
        selectRow(
          selectAction,
          truncate(`${results.length} resultado(s) para "${search.query}"`, 150),
          shown.map((item) => toOption(item, selectedId)),
        ),
        {
          type: ComponentType.ActionRow,
          components: [
            button("Nova busca", selectionCustomId(searchAction, normalized), { emoji: "🔍" }),
            button("Limpar busca", selectionCustomId("view", normalized), { emoji: "✖️" }),
          ],
        },
      ];
    }

    if (search) notices.push(`Nenhum ${isNpc ? "NPC" : "cenário"} encontrado para "${search.query}".`);

    const base = isNpc ? "NPC (opcional)" : "Cenário (obrigatório)";
    return [
      selectRow(
        selectAction,
        page.pageCount > 1 ? `${base} — página ${page.page + 1}/${page.pageCount}` : base,
        page.items.map((item) =>
          item.id === NO_NPC_VALUE
            ? { label: item.name, value: NO_NPC_VALUE, ...(state.npcId === null ? { default: true } : {}) }
            : toOption(item, selectedId),
        ),
      ),
      {
        type: ComponentType.ActionRow,
        components: [
          ...(page.pageCount > 1
            ? [
                button("Anteriores", selectionCustomId(isNpc ? "npc-" : "scene-", normalized), {
                  emoji: "◀️",
                  disabled: page.page === 0,
                }),
                button("Próximos", selectionCustomId(isNpc ? "npc+" : "scene+", normalized), {
                  emoji: "▶️",
                  disabled: page.page >= page.pageCount - 1,
                }),
              ]
            : []),
          button(noun.button, selectionCustomId(searchAction, normalized), { emoji: "🔍" }),
        ],
      },
    ];
  }

  function selectRow(action: SelectionAction, placeholder: string, opts: SelectOption[]): MessageComponent {
    return {
      type: ComponentType.ActionRow,
      components: [
        {
          type: ComponentType.StringSelect,
          custom_id: selectionCustomId(action, normalized),
          placeholder,
          options: opts,
          min_values: 1,
          max_values: 1,
        },
      ],
    };
  }

  const rows: MessageComponent[] = [...picker("npc")];
  if (scenes.length > 0) rows.push(...picker("scene"));

  rows.push({
    type: ComponentType.ActionRow,
    components: [
      {
        type: ComponentType.Button,
        style: ButtonStyle.Success,
        label: "Continuar",
        custom_id: selectionCustomId("go", normalized),
        disabled: !selectedScene,
      },
    ],
  });

  const content = [
    "**Pedido de narração**",
    scenes.length > 0
      ? "Escolha o cenário e, se quiser, um NPC — use 🔍 para procurar pelo nome. Depois clique em **Continuar**."
      : "Nenhum cenário está disponível no momento. Fale com a staff.",
    ...notices.map((notice) => `-# ${notice}`),
    "",
    `> **NPC:** ${selectedNpc ? selectedNpc.name : "Sem NPC (narração solo)"}`,
    `> **Cenário:** ${selectedScene ? selectedScene.name : "_não escolhido_"}`,
  ].join("\n");

  return { content, components: rows };
}

/** Formulário (modal) do motivo. */
export function renderReasonModal(npcId: string | null, sceneId: string) {
  return {
    custom_id: ["mod", encodeId(npcId), sceneId].join(":"),
    title: "Pedido de narração",
    components: [
      {
        type: ComponentType.ActionRow,
        components: [
          {
            type: ComponentType.TextInput,
            custom_id: "reason",
            label: "Motivo da narração",
            style: 2,
            placeholder: "O que seu personagem busca nessa cena?",
            min_length: 5,
            max_length: REASON_MAX_LENGTH,
            required: true,
          },
        ],
      },
    ],
  };
}

/** Lê o texto do campo do modal, aceitando o formato antigo (ActionRow) e o novo (Label). */
export function readModalValue(components: ModalSubmitComponent[] | undefined, customId: string): string | null {
  const stack = [...(components ?? [])];
  while (stack.length > 0) {
    const component = stack.shift()!;
    if (component.custom_id === customId && typeof component.value === "string") return component.value;
    if (component.components) stack.push(...component.components);
    if (component.component) stack.push(component.component);
  }
  return null;
}

export interface TicketView {
  id: string;
  discord_user_id: string;
  npc_name: string | null;
  scene_name: string;
  reason: string;
  status: "open" | "claimed" | "closed";
  claimed_by_discord_id: string | null;
}

/** Mensagem que abre o canal privado (marca @Narradores + jogador). */
export function renderTicketMessage(ticket: TicketView, narratorRoleIds: string[], mention: boolean): MessagePayload {
  const claimed = ticket.status === "claimed" && ticket.claimed_by_discord_id;
  const embed: Embed = {
    title: "🩸 Pedido de narração",
    color: claimed ? COLOR_GOLD : COLOR_CRIMSON,
    description: [
      `<@${ticket.discord_user_id}>, conte com mais detalhes o que você quer viver nesta cena: o objetivo do seu personagem, o clima, quem ele procura, o que está em jogo.`,
      "",
      claimed ? `Narração assumida por <@${ticket.claimed_by_discord_id}>.` : "Um narrador vai assumir em breve.",
    ].join("\n"),
    fields: [
      { name: "Cenário", value: ticket.scene_name, inline: true },
      { name: "NPC", value: ticket.npc_name ?? "Sem NPC (narração solo)", inline: true },
      { name: "Motivo", value: truncate(ticket.reason, 1024) },
    ],
    footer: { text: `Pedido ${ticket.id.slice(0, 8)}` },
  };

  return {
    ...(mention ? { content: [...narratorRoleIds.map((id) => `<@&${id}>`), `<@${ticket.discord_user_id}>`].join(" · ") } : {}),
    embeds: [embed],
    allowed_mentions: mention ? { roles: narratorRoleIds, users: [ticket.discord_user_id] } : { parse: [] },
    components: [
      {
        type: ComponentType.ActionRow,
        components: [
          {
            type: ComponentType.Button,
            style: ButtonStyle.Success,
            label: claimed ? "Assumido" : "Assumir",
            custom_id: `tk:claim:${ticket.id}`,
            disabled: Boolean(claimed),
          },
          {
            type: ComponentType.Button,
            style: ButtonStyle.Danger,
            label: "Fechar",
            custom_id: `tk:close:${ticket.id}`,
          },
        ],
      },
    ],
  };
}

export function renderCloseConfirmation(ticketId: string): MessagePayload {
  return {
    content:
      "Fechar esta narração? O canal será **apagado** e o histórico da conversa fica salvo no painel do Conselho.",
    components: [
      {
        type: ComponentType.ActionRow,
        components: [
          {
            type: ComponentType.Button,
            style: ButtonStyle.Danger,
            label: "Confirmar e fechar",
            custom_id: `tk:closeok:${ticketId}`,
          },
        ],
      },
    ],
  };
}

// ---------------------------------------------------------------
// Canal e histórico
// ---------------------------------------------------------------

/** narração-{usuário}, no formato aceito pelo Discord para canais de texto. */
export function channelNameFor(username: string): string {
  const slug = username
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_-]+/gu, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return `narração-${slug || "jogador"}`.slice(0, 100);
}

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDateTime(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

export interface TranscriptTicket {
  id: string;
  discord_user_id: string;
  discord_username: string;
  npc_name: string | null;
  scene_name: string;
  reason: string;
  created_at: string;
  claimed_by_username: string | null;
  claimed_at: string | null;
}

/** Histórico em texto puro. `messages` em ordem cronológica. */
export function buildTranscript(
  ticket: TranscriptTicket,
  messages: DiscordMessage[],
  closedBy: string,
  closedAt: string,
): string {
  const lines = [
    "VERMILLION — HISTÓRICO DE NARRAÇÃO",
    "=".repeat(48),
    `Pedido:        ${ticket.id}`,
    `Jogador:       ${ticket.discord_username} (${ticket.discord_user_id})`,
    `Cenário:       ${ticket.scene_name}`,
    `NPC:           ${ticket.npc_name ?? "Sem NPC (narração solo)"}`,
    `Aberto em:     ${formatDateTime(ticket.created_at)}`,
    `Assumido por:  ${ticket.claimed_by_username ? `${ticket.claimed_by_username} em ${formatDateTime(ticket.claimed_at!)}` : "—"}`,
    `Fechado por:   ${closedBy} em ${formatDateTime(closedAt)}`,
    `Mensagens:     ${messages.length}`,
    "",
    "Motivo:",
    ticket.reason,
    "=".repeat(48),
    "",
  ];

  for (const message of messages) {
    const name = message.member?.nick || message.author.global_name || message.author.username;
    const author = name === message.author.username ? name : `${name} (@${message.author.username})`;
    lines.push(`[${formatDateTime(message.timestamp)}] ${author}${message.author.bot ? " [bot]" : ""}:`);

    if (message.content) {
      for (const line of message.content.split("\n")) lines.push(`    ${line}`);
    }
    for (const embed of message.embeds ?? []) {
      if (embed.title) lines.push(`    [embed] ${embed.title}`);
      if (embed.description) for (const line of embed.description.split("\n")) lines.push(`    ${line}`);
      for (const field of embed.fields ?? []) lines.push(`    ${field.name}: ${field.value}`);
    }
    for (const attachment of message.attachments ?? []) {
      lines.push(`    [anexo] ${attachment.filename} — ${attachment.url}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}
