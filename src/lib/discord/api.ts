import "server-only";
import type { DiscordConfig, DiscordCredentials } from "./config";
import type { DiscordMessage, MessagePayload } from "./types";

const API_BASE = "https://discord.com/api/v10";

export class DiscordApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: string,
  ) {
    super(`Discord API ${status}: ${body.slice(0, 300)}`);
  }
}

type DiscordAuth = { botToken: string } | { bearer: string } | null;

function authHeader(auth: DiscordAuth): Record<string, string> {
  if (!auth) return {};
  return { Authorization: "botToken" in auth ? `Bot ${auth.botToken}` : `Bearer ${auth.bearer}` };
}

/**
 * Chamada REST autenticada como bot (ou como usuário, no OAuth).
 * Respeita um 429 (rate limit) esperando o retry_after uma vez.
 */
async function discordFetch<T>(
  auth: DiscordAuth,
  method: string,
  path: string,
  body?: unknown,
  extraHeaders: Record<string, string> = {},
): Promise<T> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        ...authHeader(auth),
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        "User-Agent": "DiscordBot (https://github.com, 1.0)",
        ...extraHeaders,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });

    if (response.status === 429 && attempt === 0) {
      const data = (await response.json().catch(() => ({}))) as { retry_after?: number };
      await new Promise((resolve) => setTimeout(resolve, Math.ceil((data.retry_after ?? 1) * 1000)));
      continue;
    }

    if (!response.ok) throw new DiscordApiError(response.status, await response.text());
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }
  throw new DiscordApiError(429, "rate limited");
}

// Permissões (bitfield) — https://discord.com/developers/docs/topics/permissions
const VIEW_CHANNEL = 1 << 10;
const SEND_MESSAGES = 1 << 11;
const EMBED_LINKS = 1 << 14;
const ATTACH_FILES = 1 << 15;
const READ_MESSAGE_HISTORY = 1 << 16;
const PARTICIPANT = (VIEW_CHANNEL | SEND_MESSAGES | EMBED_LINKS | ATTACH_FILES | READ_MESSAGE_HISTORY).toString();
export const ADMINISTRATOR = BigInt(1 << 3);

/** Canal privado: @everyone sem acesso; jogador, cargos marcados e o próprio bot com acesso. */
export function createPrivateChannel(
  config: DiscordConfig,
  name: string,
  playerId: string,
  topic: string,
): Promise<{ id: string }> {
  return discordFetch(
    config,
    "POST",
    `/guilds/${config.guildId}/channels`,
    {
      name,
      type: 0,
      parent_id: config.categoryId,
      topic,
      permission_overwrites: [
        { id: config.guildId, type: 0, deny: String(VIEW_CHANNEL), allow: "0" },
        { id: playerId, type: 1, allow: PARTICIPANT, deny: "0" },
        ...config.narratorRoleIds.map((roleId) => ({ id: roleId, type: 0, allow: PARTICIPANT, deny: "0" })),
        { id: config.applicationId, type: 1, allow: PARTICIPANT, deny: "0" },
      ],
    },
    { "X-Audit-Log-Reason": encodeURIComponent("Pedido de narração") },
  );
}

/** true se o canal ainda existe; false se foi apagado (404). */
export async function channelExists(config: DiscordConfig, channelId: string): Promise<boolean> {
  try {
    await discordFetch(config, "GET", `/channels/${channelId}`);
    return true;
  } catch (error) {
    if (error instanceof DiscordApiError && error.status === 404) return false;
    throw error;
  }
}

export function deleteChannel(config: DiscordConfig, channelId: string): Promise<void> {
  return discordFetch(config, "DELETE", `/channels/${channelId}`, undefined, {
    "X-Audit-Log-Reason": encodeURIComponent("Narração encerrada"),
  });
}

export function sendChannelMessage(config: DiscordConfig, channelId: string, payload: MessagePayload) {
  return discordFetch<{ id: string }>(config, "POST", `/channels/${channelId}/messages`, payload);
}

/** Todas as mensagens do canal em ordem cronológica (limite de segurança: 5000). */
export async function fetchAllMessages(config: DiscordConfig, channelId: string): Promise<DiscordMessage[]> {
  const collected: DiscordMessage[] = [];
  let before: string | undefined;

  for (let page = 0; page < 50; page++) {
    const query = new URLSearchParams({ limit: "100", ...(before ? { before } : {}) });
    const batch = await discordFetch<DiscordMessage[]>(config, "GET", `/channels/${channelId}/messages?${query}`);
    collected.push(...batch);
    if (batch.length < 100) break;
    before = batch[batch.length - 1].id;
  }

  return collected.reverse();
}

// Webhooks da interação — autenticados pelo token da própria interação.
export function editOriginalResponse(applicationId: string, token: string, payload: MessagePayload) {
  return discordFetch(null, "PATCH", `/webhooks/${applicationId}/${token}/messages/@original`, payload);
}

export function sendFollowup(applicationId: string, token: string, payload: MessagePayload) {
  return discordFetch(null, "POST", `/webhooks/${applicationId}/${token}`, payload);
}

export function editChannelMessage(
  config: DiscordConfig,
  channelId: string,
  messageId: string,
  payload: MessagePayload,
) {
  return discordFetch<{ id: string }>(config, "PATCH", `/channels/${channelId}/messages/${messageId}`, payload);
}

// ---------------------------------------------------------------
// Estrutura do servidor (menus do painel de configuração)
// ---------------------------------------------------------------

export const ChannelType = { GuildText: 0, GuildCategory: 4, GuildAnnouncement: 5 } as const;

export interface GuildChannel {
  id: string;
  name: string;
  type: number;
  position: number;
  parent_id?: string | null;
}

export interface GuildRole {
  id: string;
  name: string;
  position: number;
  managed: boolean;
  color: number;
}

export function listGuildChannels(credentials: { botToken: string }, guildId: string) {
  return discordFetch<GuildChannel[]>(credentials, "GET", `/guilds/${guildId}/channels`);
}

export function listGuildRoles(credentials: { botToken: string }, guildId: string) {
  return discordFetch<GuildRole[]>(credentials, "GET", `/guilds/${guildId}/roles`);
}

// ---------------------------------------------------------------
// OAuth2 ("Conectar com Discord" no painel)
// ---------------------------------------------------------------

const MANAGE_CHANNELS = 1 << 4;
const MANAGE_ROLES = 1 << 28;
const MANAGE_WEBHOOKS = 1 << 29;
/**
 * Permissões pedidas ao adicionar o bot: criar/apagar canais e ajustar quem
 * vê cada um; webhooks para o Darkgram postar com o nome e a foto do
 * personagem (src/lib/discord/darkgram.ts).
 */
export const BOT_INVITE_PERMISSIONS = (BigInt(MANAGE_CHANNELS | MANAGE_ROLES | MANAGE_WEBHOOKS) | BigInt(PARTICIPANT)).toString();
export const MANAGE_GUILD = BigInt(1 << 5);

export function buildAuthorizeUrl(credentials: DiscordCredentials, redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    client_id: credentials.applicationId,
    response_type: "code",
    redirect_uri: redirectUri,
    scope: "identify guilds bot",
    permissions: BOT_INVITE_PERMISSIONS,
    state,
    prompt: "consent",
  });
  return `https://discord.com/oauth2/authorize?${params}`;
}

export interface OAuthTokenResponse {
  access_token: string;
  token_type: string;
  scope: string;
  /** Presente quando o escopo "bot" foi autorizado: o servidor escolhido. */
  guild?: { id: string; name: string };
}

export async function exchangeOAuthCode(
  credentials: DiscordCredentials,
  code: string,
  redirectUri: string,
): Promise<OAuthTokenResponse> {
  const response = await fetch(`${API_BASE}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: credentials.applicationId,
      client_secret: credentials.clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new DiscordApiError(response.status, await response.text());
  return (await response.json()) as OAuthTokenResponse;
}

/** O token do usuário só serve para conferir quem conectou; é revogado logo depois. */
export async function revokeOAuthToken(credentials: DiscordCredentials, token: string): Promise<void> {
  await fetch(`${API_BASE}/oauth2/token/revoke`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: credentials.applicationId,
      client_secret: credentials.clientSecret,
      token,
      token_type_hint: "access_token",
    }),
    cache: "no-store",
  }).catch(() => {});
}

export function getOAuthUser(accessToken: string) {
  return discordFetch<{ id: string; username: string }>({ bearer: accessToken }, "GET", "/users/@me");
}

export function getOAuthUserGuilds(accessToken: string) {
  return discordFetch<{ id: string; name: string; owner: boolean; permissions: string }[]>(
    { bearer: accessToken },
    "GET",
    "/users/@me/guilds",
  );
}
