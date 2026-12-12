"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCouncilStaff } from "@/lib/council";
import { NARRATION_CATALOG_TABLE, type NarrationCatalogKind } from "@/lib/narration";
import { buildDiscordConfig, getDiscordCredentials } from "@/lib/discord/config";
import { DiscordApiError, editChannelMessage, sendChannelMessage } from "@/lib/discord/api";
import {
  PANEL_EMBED_LIMITS,
  panelEmbedFromSettings,
  renderPanelMessage,
  type PanelEmbedContent,
} from "@/lib/discord/narration-ui";
import type { MessagePayload } from "@/lib/discord/types";
import { loadBotSettings, loadGuildStructure } from "@/lib/discord/settings";

export interface NarrationActionState {
  error?: string;
  success?: boolean;
}

const PANEL_PATH = "/app/conselho/narracoes";
const BOTS_PANEL_PATH = "/app/conselho/bots";

const kindSchema = z.enum(["npc", "scene"]);
const itemSchema = z.object({
  // 100 = limite do Discord para rótulo/descrição de opção de menu.
  name: z.string().trim().min(1, "Nome é obrigatório.").max(100, "Nome muito longo (máximo 100 caracteres)."),
  description: z
    .string()
    .trim()
    .max(100, "Descrição muito longa (máximo 100 caracteres).")
    .transform((value) => value || null),
});

const NOUN: Record<NarrationCatalogKind, string> = { npc: "NPC", scene: "cenário" };

function duplicateMessage(kind: NarrationCatalogKind) {
  return `Já existe um ${NOUN[kind]} com esse nome.`;
}

export async function createNarrationCatalogItemAction(
  _prevState: NarrationActionState,
  formData: FormData,
): Promise<NarrationActionState> {
  const kind = kindSchema.safeParse(formData.get("kind"));
  const parsed = itemSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
  });
  if (!kind.success) return { error: "Tipo inválido." };
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { supabase } = await requireCouncilStaff();
  const table = NARRATION_CATALOG_TABLE[kind.data];

  // Menus do Discord e painel listam em ordem alfabética (sort_order não é mais usado).
  const { error } = await supabase.from(table).insert({
    name: parsed.data.name,
    description: parsed.data.description,
  });

  if (error) return { error: error.code === "23505" ? duplicateMessage(kind.data) : "Não foi possível salvar." };

  revalidatePath(PANEL_PATH);
  revalidatePath(BOTS_PANEL_PATH);
  return { success: true };
}

export async function updateNarrationCatalogItemAction(
  kind: NarrationCatalogKind,
  id: string,
  input: { name: string; description: string },
): Promise<NarrationActionState> {
  const parsedKind = kindSchema.safeParse(kind);
  const parsed = itemSchema.safeParse(input);
  if (!parsedKind.success) return { error: "Tipo inválido." };
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { supabase } = await requireCouncilStaff();
  const { error } = await supabase
    .from(NARRATION_CATALOG_TABLE[parsedKind.data])
    .update({ name: parsed.data.name, description: parsed.data.description })
    .eq("id", id);

  if (error) return { error: error.code === "23505" ? duplicateMessage(parsedKind.data) : "Não foi possível salvar." };

  revalidatePath(PANEL_PATH);
  revalidatePath(BOTS_PANEL_PATH);
  return { success: true };
}

export async function setNarrationCatalogItemAvailabilityAction(
  kind: NarrationCatalogKind,
  id: string,
  isAvailable: boolean,
): Promise<NarrationActionState> {
  const parsedKind = kindSchema.safeParse(kind);
  if (!parsedKind.success) return { error: "Tipo inválido." };

  const { supabase } = await requireCouncilStaff();
  const { error } = await supabase
    .from(NARRATION_CATALOG_TABLE[parsedKind.data])
    .update({ is_available: isAvailable })
    .eq("id", id);

  if (error) return { error: "Não foi possível salvar." };
  revalidatePath(PANEL_PATH);
  revalidatePath(BOTS_PANEL_PATH);
  return { success: true };
}

/** Pedidos antigos mantêm o nome (snapshot) mesmo após a remoção. */
export async function deleteNarrationCatalogItemAction(
  kind: NarrationCatalogKind,
  id: string,
): Promise<NarrationActionState> {
  const parsedKind = kindSchema.safeParse(kind);
  if (!parsedKind.success) return { error: "Tipo inválido." };

  const { supabase } = await requireCouncilStaff();
  const { error } = await supabase.from(NARRATION_CATALOG_TABLE[parsedKind.data]).delete().eq("id", id);

  if (error) return { error: "Não foi possível remover." };
  revalidatePath(PANEL_PATH);
  revalidatePath(BOTS_PANEL_PATH);
  return { success: true };
}

/**
 * Publica o embed do painel no canal escolhido, com o texto salvo na
 * aba Embed. Se já existe uma mensagem do painel nesse canal, edita em
 * vez de duplicar; se ela foi apagada, publica de novo.
 */
async function publishPanel(
  supabase: Awaited<ReturnType<typeof requireCouncilStaff>>["supabase"],
): Promise<NarrationActionState> {
  const settings = await loadBotSettings(supabase);
  const config = buildDiscordConfig(getDiscordCredentials(), settings);
  if (!config) return { error: "Termine a configuração (servidor, categoria, canal e cargos) antes de enviar." };

  const payload = renderPanelMessage(panelEmbedFromSettings(settings));
  let messageId: string;
  try {
    messageId = await upsertPanelMessage(config, settings?.panel_message_id ?? null, payload);
  } catch (error) {
    console.error("[discord-narration]", error);
    return { error: "O Discord recusou a mensagem. Confira se o bot consegue ver e escrever no canal do painel." };
  }

  await supabase.from("discord_bot_settings").update({ panel_message_id: messageId }).eq("id", true);
  revalidatePath(PANEL_PATH);
  revalidatePath(BOTS_PANEL_PATH);
  return { success: true };
}

async function upsertPanelMessage(
  config: NonNullable<ReturnType<typeof buildDiscordConfig>>,
  existingMessageId: string | null,
  payload: MessagePayload,
): Promise<string> {
  if (existingMessageId) {
    try {
      const edited = await editChannelMessage(config, config.panelChannelId, existingMessageId, payload);
      return edited.id;
    } catch (error) {
      if (!(error instanceof DiscordApiError && error.status === 404)) throw error;
    }
  }
  const sent = await sendChannelMessage(config, config.panelChannelId, payload);
  return sent.id;
}

const snowflake = z.string().regex(/^\d+$/);

const settingsSchema = z.object({
  categoryId: z.string().min(1, "Escolha a categoria.").pipe(snowflake),
  panelChannelId: z.string().min(1, "Escolha o canal do painel.").pipe(snowflake),
  narratorRoleIds: z
    .array(snowflake)
    .min(1, "Escolha pelo menos um cargo para ser marcado.")
    .max(10, "No máximo 10 cargos."),
});

export interface BotSettingsInput {
  categoryId: string;
  panelChannelId: string;
  narratorRoleIds: string[];
}

/** Salva categoria/canal/cargos, conferindo que existem no servidor conectado. */
export async function saveDiscordBotSettingsAction(input: BotSettingsInput): Promise<NarrationActionState> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { supabase } = await requireCouncilStaff();
  const credentials = getDiscordCredentials();
  const settings = await loadBotSettings(supabase);
  if (!credentials || !settings?.guild_id) return { error: "Conecte o servidor do Discord primeiro." };

  let structure;
  try {
    structure = await loadGuildStructure(credentials, settings.guild_id);
  } catch {
    return { error: "Não consegui ler o servidor. O bot ainda está nele? Tente reconectar." };
  }

  const { categoryId, panelChannelId } = parsed.data;
  const narratorRoleIds = [...new Set(parsed.data.narratorRoleIds)];
  if (!structure.categories.some((c) => c.id === categoryId)) return { error: "Categoria não encontrada no servidor." };
  if (!structure.textChannels.some((c) => c.id === panelChannelId)) return { error: "Canal não encontrado no servidor." };
  if (!narratorRoleIds.every((id) => structure.roles.some((r) => r.id === id))) {
    return { error: "Algum cargo escolhido não existe mais no servidor." };
  }

  const { error } = await supabase
    .from("discord_bot_settings")
    .update({
      narration_category_id: categoryId,
      panel_channel_id: panelChannelId,
      narrator_role_ids: narratorRoleIds,
      // Trocou de canal: a mensagem antiga do painel não é mais editável por lá.
      ...(panelChannelId !== settings.panel_channel_id ? { panel_message_id: null } : {}),
    })
    .eq("id", true);

  if (error) return { error: "Não foi possível salvar." };
  revalidatePath(PANEL_PATH);
  revalidatePath(BOTS_PANEL_PATH);
  return { success: true };
}

const embedSchema = z.object({
  title: z.string().max(PANEL_EMBED_LIMITS.title, "Título muito longo."),
  description: z.string().max(PANEL_EMBED_LIMITS.description, "Descrição muito longa."),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida."),
  footer: z.string().max(PANEL_EMBED_LIMITS.footer, "Rodapé muito longo."),
  buttonLabel: z
    .string()
    .trim()
    .min(1, "O botão precisa de um texto.")
    .max(PANEL_EMBED_LIMITS.buttonLabel, "Texto do botão muito longo."),
});

/**
 * Salva o texto do embed do painel. Com `publish`, já envia (ou atualiza)
 * a mensagem no canal do painel.
 */
export async function savePanelEmbedAction(
  input: PanelEmbedContent,
  options: { publish: boolean },
): Promise<NarrationActionState> {
  const parsed = embedSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (!parsed.data.title.trim() && !parsed.data.description.trim()) {
    return { error: "Escreva pelo menos um título ou uma descrição." };
  }

  const { supabase } = await requireCouncilStaff();
  const { error } = await supabase
    .from("discord_bot_settings")
    .update({
      panel_embed_title: parsed.data.title,
      panel_embed_description: parsed.data.description,
      panel_embed_color: parsed.data.color.toLowerCase(),
      panel_embed_footer: parsed.data.footer,
      panel_button_label: parsed.data.buttonLabel,
    })
    .eq("id", true);
  if (error) return { error: "Não foi possível salvar o embed." };

  if (options.publish) return publishPanel(supabase);

  revalidatePath(PANEL_PATH);
  revalidatePath(BOTS_PANEL_PATH);
  return { success: true };
}
