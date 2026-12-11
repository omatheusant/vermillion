import { NextResponse } from "next/server";
import { buildDiscordConfig, getDiscordCredentials } from "@/lib/discord/config";
import { handleInteraction } from "@/lib/discord/narration-handlers";
import { loadBotSettings } from "@/lib/discord/settings";
import {
  InteractionResponseType,
  InteractionType,
  MessageFlags,
  type DiscordInteraction,
} from "@/lib/discord/types";
import { verifyDiscordSignature } from "@/lib/discord/verify";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Interactions Endpoint URL do bot de narração (configurada no Discord
 * Developer Portal). Toda requisição sem assinatura Ed25519 válida
 * recebe 401 antes de qualquer leitura do banco.
 */
export const maxDuration = 60;

export async function POST(request: Request) {
  const credentials = getDiscordCredentials();
  if (!credentials) return NextResponse.json({ error: "Bot não configurado." }, { status: 503 });

  const rawBody = await request.text();
  const valid = await verifyDiscordSignature(
    rawBody,
    request.headers.get("x-signature-ed25519"),
    request.headers.get("x-signature-timestamp"),
    credentials.publicKey,
  );
  if (!valid) return NextResponse.json({ error: "Assinatura inválida." }, { status: 401 });

  let interaction: DiscordInteraction;
  try {
    interaction = JSON.parse(rawBody) as DiscordInteraction;
  } catch {
    return NextResponse.json({ error: "Corpo inválido." }, { status: 400 });
  }

  // O Discord valida a URL com um PING antes de qualquer configuração no painel.
  if (interaction.type === InteractionType.Ping) {
    return NextResponse.json({ type: InteractionResponseType.Pong });
  }

  const config = buildDiscordConfig(credentials, await loadBotSettings(createAdminClient()));
  if (!config) {
    return NextResponse.json({
      type: InteractionResponseType.ChannelMessageWithSource,
      data: { content: "O bot de narração ainda está sendo configurado pela staff.", flags: MessageFlags.Ephemeral },
    });
  }

  return NextResponse.json(handleInteraction(interaction, config));
}
