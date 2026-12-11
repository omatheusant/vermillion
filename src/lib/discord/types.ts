/**
 * Subconjunto mínimo da API de Interactions do Discord usado pelo bot de
 * narração — só o que o fluxo lê/escreve, sem puxar discord.js (o bot é
 * 100% HTTP: sem gateway, sem processo rodando 24h).
 */

export const InteractionType = {
  Ping: 1,
  ApplicationCommand: 2,
  MessageComponent: 3,
  ModalSubmit: 5,
} as const;

export const InteractionResponseType = {
  Pong: 1,
  ChannelMessageWithSource: 4,
  DeferredChannelMessageWithSource: 5,
  DeferredUpdateMessage: 6,
  UpdateMessage: 7,
  Modal: 9,
} as const;

export const ComponentType = {
  ActionRow: 1,
  Button: 2,
  StringSelect: 3,
  TextInput: 4,
  Label: 18,
} as const;

export const ButtonStyle = {
  Primary: 1,
  Secondary: 2,
  Success: 3,
  Danger: 4,
} as const;

export const MessageFlags = {
  Ephemeral: 1 << 6,
} as const;

export interface DiscordUser {
  id: string;
  username: string;
  global_name?: string | null;
  bot?: boolean;
}

export interface DiscordMember {
  user: DiscordUser;
  nick?: string | null;
  roles: string[];
  permissions?: string;
}

export interface ModalSubmitComponent {
  type: number;
  custom_id?: string;
  value?: string;
  components?: ModalSubmitComponent[];
  component?: ModalSubmitComponent;
}

export interface DiscordInteraction {
  id: string;
  application_id: string;
  type: number;
  token: string;
  guild_id?: string;
  channel_id?: string;
  member?: DiscordMember;
  user?: DiscordUser;
  message?: { id: string };
  data?: {
    custom_id?: string;
    component_type?: number;
    values?: string[];
    components?: ModalSubmitComponent[];
  };
}

export interface SelectOption {
  label: string;
  value: string;
  description?: string;
  default?: boolean;
}

export interface MessageComponent {
  type: number;
  custom_id?: string;
  label?: string;
  style?: number;
  disabled?: boolean;
  placeholder?: string;
  options?: SelectOption[];
  min_values?: number;
  max_values?: number;
  min_length?: number;
  max_length?: number;
  required?: boolean;
  emoji?: { name: string };
  components?: MessageComponent[];
}

export interface Embed {
  title?: string;
  description?: string;
  color?: number;
  fields?: { name: string; value: string; inline?: boolean }[];
  footer?: { text: string };
  timestamp?: string;
}

export interface MessagePayload {
  content?: string;
  embeds?: Embed[];
  components?: MessageComponent[];
  flags?: number;
  allowed_mentions?: { parse?: string[]; roles?: string[]; users?: string[] };
}

export interface DiscordMessage {
  id: string;
  content: string;
  timestamp: string;
  author: DiscordUser;
  member?: { nick?: string | null };
  attachments?: { filename: string; url: string }[];
  embeds?: Embed[];
}
