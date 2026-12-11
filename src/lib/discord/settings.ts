import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { ChannelType, listGuildChannels, listGuildRoles } from "./api";
import type { DiscordBotSettings, DiscordCredentials } from "./config";

export async function loadBotSettings(supabase: SupabaseClient<Database>): Promise<DiscordBotSettings | null> {
  const { data, error } = await supabase.from("discord_bot_settings").select("*").eq("id", true).maybeSingle();
  if (error) throw error;
  return data;
}

export interface GuildOption {
  id: string;
  label: string;
}

export interface GuildStructure {
  categories: GuildOption[];
  textChannels: GuildOption[];
  roles: GuildOption[];
}

/** Categorias, canais de texto e cargos do servidor, na ordem em que aparecem no Discord. */
export async function loadGuildStructure(credentials: DiscordCredentials, guildId: string): Promise<GuildStructure> {
  const [channels, roles] = await Promise.all([
    listGuildChannels(credentials, guildId),
    listGuildRoles(credentials, guildId),
  ]);

  const categories = channels
    .filter((c) => c.type === ChannelType.GuildCategory)
    .sort((a, b) => a.position - b.position);
  const categoryPosition = new Map(categories.map((c) => [c.id, c.position]));
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  const textChannels = channels
    .filter((c) => c.type === ChannelType.GuildText || c.type === ChannelType.GuildAnnouncement)
    .sort((a, b) => {
      const pa = a.parent_id ? (categoryPosition.get(a.parent_id) ?? -1) : -1;
      const pb = b.parent_id ? (categoryPosition.get(b.parent_id) ?? -1) : -1;
      return pa - pb || a.position - b.position;
    });

  return {
    categories: categories.map((c) => ({ id: c.id, label: c.name })),
    textChannels: textChannels.map((c) => {
      const parent = c.parent_id ? categoryName.get(c.parent_id) : null;
      return { id: c.id, label: parent ? `#${c.name} — ${parent}` : `#${c.name}` };
    }),
    // @everyone (id = guild) e cargos gerenciados por integrações não servem como "Narradores".
    roles: roles
      .filter((r) => r.id !== guildId && !r.managed)
      .sort((a, b) => b.position - a.position)
      .map((r) => ({ id: r.id, label: `@${r.name}` })),
  };
}
