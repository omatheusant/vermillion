import "server-only";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { DiscordConfig } from "./config";
import {
  ADMINISTRATOR,
  channelExists,
  createPrivateChannel,
  deleteChannel,
  editOriginalResponse,
  fetchAllMessages,
  sendChannelMessage,
  sendFollowup,
} from "./api";
import {
  INITIAL_SELECTION,
  REASON_MAX_LENGTH,
  applySelection,
  buildTranscript,
  channelNameFor,
  parseCustomId,
  readModalValue,
  renderCloseConfirmation,
  renderReasonModal,
  renderSearchModal,
  renderSelectionMessage,
  searchCatalog,
  renderTicketMessage,
  type CatalogItem,
} from "./narration-ui";
import {
  InteractionResponseType,
  InteractionType,
  MessageFlags,
  type DiscordInteraction,
  type DiscordMember,
  type MessagePayload,
} from "./types";

import { TRANSCRIPT_BUCKET } from "@/lib/narration";

type Db = ReturnType<typeof createAdminClient>;
type InteractionReply = { type: number; data?: unknown };

const LOG_PREFIX = "[discord-narration]";
const PENDING_CHANNEL_GRACE_MS = 5 * 60 * 1000;

function ephemeral(content: string): InteractionReply {
  return {
    type: InteractionResponseType.ChannelMessageWithSource,
    data: { content, flags: MessageFlags.Ephemeral, allowed_mentions: { parse: [] } },
  };
}

function isNarrator(member: DiscordMember | undefined, config: DiscordConfig): boolean {
  if (!member) return false;
  if (member.roles.some((role) => config.narratorRoleIds.includes(role))) return true;
  try {
    return (BigInt(member.permissions ?? "0") & ADMINISTRATOR) === ADMINISTRATOR;
  } catch {
    return false;
  }
}

/** Roda depois de responder ao Discord (limite de 3s); erro vira mensagem para quem clicou. */
function later(interaction: DiscordInteraction, task: () => Promise<void>) {
  after(async () => {
    try {
      await task();
    } catch (error) {
      console.error(LOG_PREFIX, error);
      await editOriginalResponse(interaction.application_id, interaction.token, {
        content: "Algo deu errado do lado do bot. Tente de novo em instantes ou chame a staff.",
        components: [],
      }).catch(() => {});
    }
  });
}

function editOriginal(interaction: DiscordInteraction, payload: MessagePayload) {
  return editOriginalResponse(interaction.application_id, interaction.token, {
    allowed_mentions: { parse: [] },
    ...payload,
  });
}

async function loadCatalog(db: Db): Promise<{ npcs: CatalogItem[]; scenes: CatalogItem[] }> {
  const [npcs, scenes] = await Promise.all([
    db
      .from("narration_npcs")
      .select("id, name, description")
      .eq("is_available", true)
      .order("name"),
    db
      .from("narration_scenes")
      .select("id, name, description")
      .eq("is_available", true)
      .order("name"),
  ]);
  if (npcs.error) throw npcs.error;
  if (scenes.error) throw scenes.error;
  return { npcs: npcs.data, scenes: scenes.data };
}

/**
 * Pedido ativo do jogador. Se o canal foi apagado à mão (ou a criação
 * travou no meio), o registro é encerrado aqui para o jogador não
 * ficar preso — o bot não escuta eventos do gateway, então essa é a
 * hora de reconciliar.
 */
async function findActiveTicket(db: Db, config: DiscordConfig, discordUserId: string) {
  const { data: ticket, error } = await db
    .from("narration_tickets")
    .select("id, channel_id, created_at")
    .eq("discord_user_id", discordUserId)
    .neq("status", "closed")
    .maybeSingle();
  if (error) throw error;
  if (!ticket) return null;

  const stillCreating = Date.now() - new Date(ticket.created_at).getTime() < PENDING_CHANNEL_GRACE_MS;
  const orphaned = ticket.channel_id
    ? !(await channelExists(config, ticket.channel_id))
    : !stillCreating;

  if (!orphaned) return ticket;

  await db
    .from("narration_tickets")
    .update({
      status: "closed",
      closed_at: new Date().toISOString(),
      closed_by_username: "sistema (canal não encontrado)",
    })
    .eq("id", ticket.id)
    .neq("status", "closed");
  return null;
}

function alreadyOpenMessage(channelId: string | null): string {
  return channelId
    ? `Você já tem uma narração aberta em <#${channelId}>. Ela precisa ser fechada por um narrador antes de você pedir outra.`
    : "Seu pedido anterior ainda está sendo criado. Aguarde um instante.";
}

// ---------------------------------------------------------------
// Entrada
// ---------------------------------------------------------------

export function handleInteraction(interaction: DiscordInteraction, config: DiscordConfig): InteractionReply {
  if (interaction.type === InteractionType.Ping) return { type: InteractionResponseType.Pong };

  if (interaction.guild_id !== config.guildId || !interaction.member) {
    return ephemeral("Este bot só funciona dentro do servidor do Vermillion.");
  }

  const parsed = parseCustomId(interaction.data?.custom_id ?? "");
  const member = interaction.member;

  if (interaction.type === InteractionType.MessageComponent) {
    switch (parsed.kind) {
      case "start":
        return handleStart(interaction, config, member);
      case "selection":
        if (parsed.action === "npc?" || parsed.action === "scene?") {
          return {
            type: InteractionResponseType.Modal,
            data: renderSearchModal(parsed.action === "npc?" ? "npc" : "scene", parsed.state),
          };
        }
        if (parsed.action === "go") {
          if (!parsed.state.sceneId) return ephemeral("Escolha um cenário antes de continuar.");
          return { type: InteractionResponseType.Modal, data: renderReasonModal(parsed.state.npcId, parsed.state.sceneId) };
        }
        return handleSelection(interaction, parsed.action, parsed.state);
      case "claim":
        if (!isNarrator(member, config)) return ephemeral("Só narradores podem assumir uma narração.");
        return handleClaim(interaction, config, member, parsed.ticketId);
      case "close":
        if (!isNarrator(member, config)) return ephemeral("Só narradores podem fechar uma narração.");
        return {
          type: InteractionResponseType.ChannelMessageWithSource,
          data: { ...renderCloseConfirmation(parsed.ticketId), flags: MessageFlags.Ephemeral },
        };
      case "close-confirm":
        if (!isNarrator(member, config)) return ephemeral("Só narradores podem fechar uma narração.");
        return handleClose(interaction, config, member, parsed.ticketId);
    }
  }

  if (interaction.type === InteractionType.ModalSubmit && parsed.kind === "modal") {
    return handleModalSubmit(interaction, config, member, parsed.npcId, parsed.sceneId);
  }

  if (interaction.type === InteractionType.ModalSubmit && parsed.kind === "search") {
    return handleSearch(interaction, parsed.target, parsed.state);
  }

  return ephemeral("Este botão não é mais válido. Use o painel em #solicitar-narração.");
}

// ---------------------------------------------------------------
// Fluxo do jogador
// ---------------------------------------------------------------

function handleStart(interaction: DiscordInteraction, config: DiscordConfig, member: DiscordMember): InteractionReply {
  later(interaction, async () => {
    const db = createAdminClient();
    const active = await findActiveTicket(db, config, member.user.id);
    if (active) {
      await editOriginal(interaction, { content: alreadyOpenMessage(active.channel_id) });
      return;
    }
    const { npcs, scenes } = await loadCatalog(db);
    await editOriginal(interaction, renderSelectionMessage(INITIAL_SELECTION, npcs, scenes));
  });

  return {
    type: InteractionResponseType.DeferredChannelMessageWithSource,
    data: { flags: MessageFlags.Ephemeral },
  };
}

function handleSelection(
  interaction: DiscordInteraction,
  action: Parameters<typeof applySelection>[1],
  state: Parameters<typeof applySelection>[0],
): InteractionReply {
  later(interaction, async () => {
    const { npcs, scenes } = await loadCatalog(createAdminClient());
    const next = applySelection(state, action, interaction.data?.values?.[0]);
    // Depois de escolher (inclusive num resultado de busca), o menu volta
    // à página normal já posicionada no item escolhido.
    await editOriginal(
      interaction,
      renderSelectionMessage(next, npcs, scenes, { focusSelected: action === "npc" || action === "scene" }),
    );
  });

  return { type: InteractionResponseType.DeferredUpdateMessage };
}

/** Busca por nome: um resultado só já fica selecionado; vários viram um menu filtrado. */
function handleSearch(
  interaction: DiscordInteraction,
  target: "npc" | "scene",
  state: Parameters<typeof applySelection>[0],
): InteractionReply {
  const query = readModalValue(interaction.data?.components, "query")?.trim() ?? "";
  if (!query) return ephemeral("Digite parte do nome para buscar.");

  later(interaction, async () => {
    const { npcs, scenes } = await loadCatalog(createAdminClient());
    const results = searchCatalog(target === "npc" ? npcs : scenes, query);

    if (results.length === 1) {
      const [match] = results;
      const next = target === "npc" ? { ...state, npcId: match.id } : { ...state, sceneId: match.id };
      await editOriginal(
        interaction,
        renderSelectionMessage(next, npcs, scenes, {
          focusSelected: true,
          notice: `${target === "npc" ? "NPC" : "Cenário"} encontrado e selecionado: ${match.name}`,
        }),
      );
      return;
    }

    await editOriginal(interaction, renderSelectionMessage(state, npcs, scenes, { search: { target, query } }));
  });

  return { type: InteractionResponseType.DeferredUpdateMessage };
}

function handleModalSubmit(
  interaction: DiscordInteraction,
  config: DiscordConfig,
  member: DiscordMember,
  npcId: string | null,
  sceneId: string,
): InteractionReply {
  const reason = readModalValue(interaction.data?.components, "reason")?.trim() ?? "";
  if (reason.length === 0 || reason.length > REASON_MAX_LENGTH) {
    return ephemeral("Escreva o motivo da narração (até 1000 caracteres).");
  }

  later(interaction, async () => {
    const db = createAdminClient();
    const user = member.user;

    const active = await findActiveTicket(db, config, user.id);
    if (active) {
      await editOriginal(interaction, { content: alreadyOpenMessage(active.channel_id), components: [] });
      return;
    }

    const { data: ticketId, error } = await db.rpc("open_narration_ticket", {
      p_discord_user_id: user.id,
      p_discord_username: user.username,
      // null = narração solo; o gerador de tipos não marca args de RPC como nullable.
      p_npc_id: npcId as string,
      p_scene_id: sceneId,
      p_reason: reason,
    });

    if (error || !ticketId) {
      const content =
        error?.code === "23505"
          ? alreadyOpenMessage(null)
          : error?.code === "P0001"
            ? `${error.message} Abra o pedido de novo pelo painel e escolha outra opção.`
            : "Não consegui registrar seu pedido. Tente de novo em instantes.";
      if (error && error.code !== "23505" && error.code !== "P0001") console.error(LOG_PREFIX, error);
      await editOriginal(interaction, { content, components: [] });
      return;
    }

    const { data: ticket, error: loadError } = await db
      .from("narration_tickets")
      .select("*")
      .eq("id", ticketId)
      .single();
    if (loadError) throw loadError;

    let channelId: string;
    try {
      const topic = [`Pedido de narração de ${user.username}`, ticket.scene_name, ticket.npc_name]
        .filter(Boolean)
        .join(" · ");
      const channel = await createPrivateChannel(config, channelNameFor(user.username), user.id, topic);
      channelId = channel.id;
    } catch (channelError) {
      // Libera a vaga: sem canal, o pedido não existe de verdade.
      await db.from("narration_tickets").delete().eq("id", ticketId);
      throw channelError;
    }

    await db.from("narration_tickets").update({ channel_id: channelId }).eq("id", ticketId);
    await sendChannelMessage(config, channelId, renderTicketMessage(ticket, config.narratorRoleIds, true));

    await editOriginal(interaction, {
      content: `Sua narração foi aberta em <#${channelId}>. Um narrador vai assumir em breve.`,
      components: [],
    });
  });

  return { type: InteractionResponseType.DeferredUpdateMessage };
}

// ---------------------------------------------------------------
// Fluxo do narrador
// ---------------------------------------------------------------

function handleClaim(
  interaction: DiscordInteraction,
  config: DiscordConfig,
  member: DiscordMember,
  ticketId: string,
): InteractionReply {
  later(interaction, async () => {
    const db = createAdminClient();

    const { data: claimed, error } = await db
      .from("narration_tickets")
      .update({
        status: "claimed",
        claimed_by_discord_id: member.user.id,
        claimed_by_username: member.user.username,
        claimed_at: new Date().toISOString(),
      })
      .eq("id", ticketId)
      .eq("status", "open")
      .select("*")
      .maybeSingle();
    if (error) throw error;

    if (!claimed) {
      const { data: current } = await db
        .from("narration_tickets")
        .select("status, claimed_by_discord_id")
        .eq("id", ticketId)
        .maybeSingle();
      const content =
        current?.status === "claimed"
          ? `Esta narração já foi assumida por <@${current.claimed_by_discord_id}>.`
          : "Esta narração não está mais aberta.";
      await sendFollowup(interaction.application_id, interaction.token, {
        content,
        flags: MessageFlags.Ephemeral,
        allowed_mentions: { parse: [] },
      });
      return;
    }

    await editOriginal(interaction, renderTicketMessage(claimed, config.narratorRoleIds, false));
    await sendFollowup(interaction.application_id, interaction.token, {
      content: `🕯️ <@${member.user.id}> assumiu esta narração, <@${claimed.discord_user_id}>.`,
      allowed_mentions: { users: [claimed.discord_user_id] },
    });
  });

  return { type: InteractionResponseType.DeferredUpdateMessage };
}

function handleClose(
  interaction: DiscordInteraction,
  config: DiscordConfig,
  member: DiscordMember,
  ticketId: string,
): InteractionReply {
  later(interaction, async () => {
    const db = createAdminClient();

    const { data: ticket, error } = await db.from("narration_tickets").select("*").eq("id", ticketId).maybeSingle();
    if (error) throw error;
    if (!ticket || ticket.status === "closed") {
      await editOriginal(interaction, { content: "Esta narração já foi fechada.", components: [] });
      return;
    }

    const closedAt = new Date().toISOString();
    const messages = ticket.channel_id ? await fetchAllMessages(config, ticket.channel_id) : [];
    const transcript = buildTranscript(ticket, messages, member.user.username, closedAt);
    const path = `${ticket.id}.txt`;

    const { error: uploadError } = await db.storage
      .from(TRANSCRIPT_BUCKET)
      .upload(path, new Blob([transcript], { type: "text/plain;charset=utf-8" }), {
        contentType: "text/plain;charset=utf-8",
        upsert: true,
      });
    if (uploadError) {
      console.error(LOG_PREFIX, uploadError);
      await editOriginal(interaction, {
        content: "Não consegui salvar o histórico, então o canal **não** foi apagado. Tente fechar de novo.",
        components: [],
      });
      return;
    }

    const { error: updateError } = await db
      .from("narration_tickets")
      .update({
        status: "closed",
        closed_at: closedAt,
        closed_by_discord_id: member.user.id,
        closed_by_username: member.user.username,
        transcript_storage_path: path,
        message_count: messages.length,
      })
      .eq("id", ticket.id)
      .neq("status", "closed");
    if (updateError) throw updateError;

    if (ticket.channel_id) {
      try {
        await deleteChannel(config, ticket.channel_id);
      } catch (deleteError) {
        console.error(LOG_PREFIX, deleteError);
        await editOriginal(interaction, {
          content: "Histórico salvo e pedido fechado, mas não consegui apagar o canal. Apague-o manualmente.",
          components: [],
        });
      }
    }
  });

  return {
    type: InteractionResponseType.UpdateMessage,
    data: { content: "Salvando o histórico e fechando o canal…", components: [] },
  };
}
