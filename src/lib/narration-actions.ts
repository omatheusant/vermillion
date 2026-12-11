"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCouncilStaff } from "@/lib/council";
import { NARRATION_CATALOG_TABLE, type NarrationCatalogKind } from "@/lib/narration";
import { buildDiscordConfig, getDiscordCredentials } from "@/lib/discord/config";
import { DiscordApiError, editChannelMessage, sendChannelMessage } from "@/lib/discord/api";
import { renderPanelMessage } from "@/lib/discord/narration-ui";
import { loadBotSettings, loadGuildStructure } from "@/lib/discord/settings";

export interface NarrationActionState {
  error?: string;
  success?: boolean;
}

const PANEL_PATH = "/app/conselho/narracoes";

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

  // Novo item entra no fim da lista do menu do Discord.
  const { data: last } = await supabase
    .from(table)
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from(table).insert({
    name: parsed.data.name,
    description: parsed.data.description,
    sort_order: (last?.sort_order ?? 0) + 1,
  });

  if (error) return { error: error.code === "23505" ? duplicateMessage(kind.data) : "Não foi possível salvar." };

  revalidatePath(PANEL_PATH);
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
  return { success: true };
}

/**
 * Publica o embed com o botão "Solicitar narração" no canal escolhido.
 * Se já existe uma mensagem do painel nesse canal, edita em vez de
 * duplicar; se ela foi apagada, publica de novo.
 */
export async function publishNarrationPanelAction(): Promise<NarrationActionState> {
  const { supabase } = await requireCouncilStaff();

  const settings = await loadBotSettings(supabase);
  const config = buildDiscordConfig(getDiscordCredentials(), settings);
  if (!config) return { error: "Termine a configuração do bot antes de publicar o painel." };

  let messageId: string;
  try {
    messageId = await upsertPanelMessage(config, settings?.panel_message_id ?? null);
  } catch (error) {
    console.error("[discord-narration]", error);
    return { error: "O Discord recusou a mensagem. Confira se o bot consegue ver e escrever no canal do painel." };
  }

  await supabase.from("discord_bot_settings").update({ panel_message_id: messageId }).eq("id", true);
  revalidatePath(PANEL_PATH);
  return { success: true };
}

async function upsertPanelMessage(
  config: NonNullable<ReturnType<typeof buildDiscordConfig>>,
  existingMessageId: string | null,
): Promise<string> {
  if (existingMessageId) {
    try {
      const edited = await editChannelMessage(config, config.panelChannelId, existingMessageId, renderPanelMessage());
      return edited.id;
    } catch (error) {
      if (!(error instanceof DiscordApiError && error.status === 404)) throw error;
    }
  }
  const sent = await sendChannelMessage(config, config.panelChannelId, renderPanelMessage());
  return sent.id;
}

const settingsSchema = z.object({
  categoryId: z.string().regex(/^\d+$/, "Escolha a categoria."),
  panelChannelId: z.string().regex(/^\d+$/, "Escolha o canal do painel."),
  narratorRoleId: z.string().regex(/^\d+$/, "Escolha o cargo dos narradores."),
});

/** Salva categoria/canal/cargo, conferindo que existem no servidor conectado. */
export async function saveDiscordBotSettingsAction(
  _prevState: NarrationActionState,
  formData: FormData,
): Promise<NarrationActionState> {
  const parsed = settingsSchema.safeParse({
    categoryId: String(formData.get("categoryId") ?? ""),
    panelChannelId: String(formData.get("panelChannelId") ?? ""),
    narratorRoleId: String(formData.get("narratorRoleId") ?? ""),
  });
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

  const { categoryId, panelChannelId, narratorRoleId } = parsed.data;
  if (!structure.categories.some((c) => c.id === categoryId)) return { error: "Categoria não encontrada no servidor." };
  if (!structure.textChannels.some((c) => c.id === panelChannelId)) return { error: "Canal não encontrado no servidor." };
  if (!structure.roles.some((r) => r.id === narratorRoleId)) return { error: "Cargo não encontrado no servidor." };

  const { error } = await supabase
    .from("discord_bot_settings")
    .update({
      narration_category_id: categoryId,
      panel_channel_id: panelChannelId,
      narrator_role_id: narratorRoleId,
      // Trocou de canal: a mensagem antiga do painel não é mais editável por lá.
      ...(panelChannelId !== settings.panel_channel_id ? { panel_message_id: null } : {}),
    })
    .eq("id", true);

  if (error) return { error: "Não foi possível salvar." };
  revalidatePath(PANEL_PATH);
  return { success: true };
}
