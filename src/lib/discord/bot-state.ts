import "server-only";
import { buildDiscordConfig, getDiscordCredentials, missingDiscordCredentialKeys, type DiscordBotSettings } from "./config";
import { loadGuildStructure, type GuildStructure } from "./settings";

/** Estado do bot montado uma vez por request (Conselho → Bots e Narrações). */
export async function loadBotState(settings: DiscordBotSettings | null) {
  const credentials = getDiscordCredentials();
  let structure: GuildStructure | null = null;
  let structureError = false;

  if (credentials && settings?.guild_id) {
    try {
      structure = await loadGuildStructure(credentials, settings.guild_id);
    } catch (error) {
      console.error("[discord] guild structure", error);
      structureError = true;
    }
  }

  const find = (list: GuildStructure["categories"] | undefined, id: string | null | undefined) =>
    id ? (list?.find((item) => item.id === id) ?? null) : null;

  return {
    credentials,
    missingCredentialKeys: missingDiscordCredentialKeys(),
    structure,
    structureError,
    ready: buildDiscordConfig(credentials, settings) !== null,
    category: find(structure?.categories, settings?.narration_category_id),
    panelChannel: find(structure?.textChannels, settings?.panel_channel_id),
    darkgramChannel: find(structure?.textChannels, settings?.darkgram_channel_id),
    darkgramStoriesChannel: find(structure?.textChannels, settings?.darkgram_stories_channel_id),
    roles: (settings?.narrator_role_ids ?? []).map(
      (id) => structure?.roles.find((r) => r.id === id) ?? { id, label: "Cargo removido", color: null },
    ),
  };
}

export type BotState = Awaited<ReturnType<typeof loadBotState>>;

export const BOTS_PATH = "/app/conselho/bots";
