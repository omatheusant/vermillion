import "server-only";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Configuração do bot de narração em duas partes:
 * - credenciais (segredos) → só variável de ambiente, nunca banco/client;
 * - servidor, categoria, canal e cargo → tabela discord_bot_settings,
 *   escolhidos pelo Conselho no painel (/app/conselho/narracoes?aba=configuracao).
 */
const CREDENTIAL_KEYS = [
  "DISCORD_APPLICATION_ID",
  "DISCORD_PUBLIC_KEY",
  "DISCORD_BOT_TOKEN",
  "DISCORD_CLIENT_SECRET",
] as const;

export interface DiscordCredentials {
  applicationId: string;
  publicKey: string;
  botToken: string;
  clientSecret: string;
}

export type DiscordBotSettings = Database["public"]["Tables"]["discord_bot_settings"]["Row"];

export interface DiscordConfig extends DiscordCredentials {
  guildId: string;
  categoryId: string;
  panelChannelId: string;
  narratorRoleIds: string[];
}

export function missingDiscordCredentialKeys(): string[] {
  return CREDENTIAL_KEYS.filter((key) => !process.env[key]?.trim());
}

export function getDiscordCredentials(): DiscordCredentials | null {
  if (missingDiscordCredentialKeys().length > 0) return null;
  const env = (key: (typeof CREDENTIAL_KEYS)[number]) => process.env[key]!.trim();
  return {
    applicationId: env("DISCORD_APPLICATION_ID"),
    publicKey: env("DISCORD_PUBLIC_KEY"),
    botToken: env("DISCORD_BOT_TOKEN"),
    clientSecret: env("DISCORD_CLIENT_SECRET"),
  };
}

/** O que ainda falta escolher no painel, em PT-BR. */
export function missingSettingsLabels(settings: DiscordBotSettings | null): string[] {
  const missing: string[] = [];
  if (!settings?.guild_id) missing.push("servidor");
  if (!settings?.narration_category_id) missing.push("categoria dos pedidos");
  if (!settings?.panel_channel_id) missing.push("canal do painel");
  if (!settings?.narrator_role_ids?.length) missing.push("cargos marcados");
  return missing;
}

export function buildDiscordConfig(
  credentials: DiscordCredentials | null,
  settings: DiscordBotSettings | null,
): DiscordConfig | null {
  if (!credentials || !settings || missingSettingsLabels(settings).length > 0) return null;
  return {
    ...credentials,
    guildId: settings.guild_id!,
    categoryId: settings.narration_category_id!,
    panelChannelId: settings.panel_channel_id!,
    narratorRoleIds: settings.narrator_role_ids,
  };
}
