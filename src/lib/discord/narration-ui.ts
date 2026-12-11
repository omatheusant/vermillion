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

export type SelectionAction = "npc" | "scene" | "npc-" | "npc+" | "scene-" | "scene+" | "go";

export type ParsedCustomId =
  | { kind: "start" }
  | { kind: "selection"; action: SelectionAction; state: SelectionState }
  | { kind: "modal"; npcId: string | null; sceneId: string }
  | { kind: "claim"; ticketId: string }
  | { kind: "close"; ticketId: string }
  | { kind: "close-confirm"; ticketId: string }
  | { kind: "unknown" };

const SELECTION_ACTIONS: readonly SelectionAction[] = ["npc", "scene", "npc-", "npc+", "scene-", "scene+", "go"];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function encodeId(id: string | null): string {
  return id ?? UNSET;
}

function decodeId(raw: string | undefined): string | null | undefined {
  if (raw === UNSET) return null;
  if (raw && UUID_RE.test(raw)) return raw;
  return undefined;
}

export function selectionCustomId(action: SelectionAction, state: SelectionState): string {
  return ["sel", action, state.npcPage, state.scenePage, encodeId(state.npcId), encodeId(state.sceneId)].join(":");
}

export function parseCustomId(customId: string): ParsedCustomId {
  if (customId === CUSTOM_ID_START) return { kind: "start" };

  const parts = customId.split(":");

  if (parts[0] === "sel" && parts.length === 6) {
    const action = parts[1] as SelectionAction;
    const npcPage = Number(parts[2]);
    const scenePage = Number(parts[3]);
    const npcId = decodeId(parts[4]);
    const sceneId = decodeId(parts[5]);
    if (
      !SELECTION_ACTIONS.includes(action) ||
      !Number.isInteger(npcPage) ||
      !Number.isInteger(scenePage) ||
      npcPage < 0 ||
      scenePage < 0 ||
      npcId === undefined ||
      sceneId === undefined
    ) {
      return { kind: "unknown" };
    }
    return { kind: "selection", action, state: { npcPage, scenePage, npcId, sceneId } };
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
    case "go":
      return state;
  }
}

// ---------------------------------------------------------------
// Paginação dos menus
// ---------------------------------------------------------------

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

function navRow(
  prev: SelectionAction,
  next: SelectionAction,
  noun: string,
  state: SelectionState,
  page: number,
  pageCount: number,
): MessageComponent {
  return {
    type: ComponentType.ActionRow,
    components: [
      {
        type: ComponentType.Button,
        style: ButtonStyle.Secondary,
        label: `◀ ${noun} anteriores`,
        custom_id: selectionCustomId(prev, state),
        disabled: page === 0,
      },
      {
        type: ComponentType.Button,
        style: ButtonStyle.Secondary,
        label: `Mais ${noun} ▶`,
        custom_id: selectionCustomId(next, state),
        disabled: page >= pageCount - 1,
      },
    ],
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

/** Mensagem efêmera de escolha de NPC + cenário. */
export function renderSelectionMessage(
  state: SelectionState,
  npcs: CatalogItem[],
  scenes: CatalogItem[],
): MessagePayload {
  const npcEntries: CatalogItem[] = [
    { id: NO_NPC_VALUE, name: "Sem NPC — narração solo", description: null },
    ...npcs,
  ];
  const npcPage = paginate(npcEntries, state.npcPage);
  const scenePage = paginate(scenes, state.scenePage);
  const normalized: SelectionState = { ...state, npcPage: npcPage.page, scenePage: scenePage.page };

  const selectedNpc = state.npcId ? npcs.find((n) => n.id === state.npcId) : null;
  const selectedScene = state.sceneId ? scenes.find((s) => s.id === state.sceneId) : null;

  const npcOptions = npcPage.items.map((item) => {
    if (item.id === NO_NPC_VALUE) {
      return { label: item.name, value: NO_NPC_VALUE, ...(state.npcId === null ? { default: true } : {}) };
    }
    return toOption(item, state.npcId);
  });

  const rows: MessageComponent[] = [
    {
      type: ComponentType.ActionRow,
      components: [
        {
          type: ComponentType.StringSelect,
          custom_id: selectionCustomId("npc", normalized),
          placeholder:
            npcPage.pageCount > 1 ? `NPC (opcional) — página ${npcPage.page + 1}/${npcPage.pageCount}` : "NPC (opcional)",
          options: npcOptions,
          min_values: 1,
          max_values: 1,
        },
      ],
    },
  ];

  if (npcPage.pageCount > 1) rows.push(navRow("npc-", "npc+", "NPCs", normalized, npcPage.page, npcPage.pageCount));

  if (scenes.length > 0) {
    rows.push({
      type: ComponentType.ActionRow,
      components: [
        {
          type: ComponentType.StringSelect,
          custom_id: selectionCustomId("scene", normalized),
          placeholder:
            scenePage.pageCount > 1
              ? `Cenário — página ${scenePage.page + 1}/${scenePage.pageCount}`
              : "Cenário (obrigatório)",
          options: scenePage.items.map((item) => toOption(item, state.sceneId)),
          min_values: 1,
          max_values: 1,
        },
      ],
    });
  }

  if (scenePage.pageCount > 1) {
    rows.push(navRow("scene-", "scene+", "cenários", normalized, scenePage.page, scenePage.pageCount));
  }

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
      ? "Escolha o cenário e, se quiser, um NPC. Depois clique em **Continuar** para escrever o motivo."
      : "Nenhum cenário está disponível no momento. Fale com a staff.",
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
