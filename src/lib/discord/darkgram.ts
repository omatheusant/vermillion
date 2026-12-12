import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getDiscordCredentials } from "./config";
import { DARKGRAM_BUCKET } from "@/lib/darkgram-types";
import { npcImageUrl } from "@/lib/npc-groups";

const API_BASE = "https://discord.com/api/v10";
const EMBED_COLOR = 0x941d36; // carmesim do Vermillion
const PUBLIC_BUCKET = "darkgram-public";
const UA = "DiscordBot (https://github.com, 1.0)";

type Admin = ReturnType<typeof createAdminClient>;
type Webhook = { id: string; token: string };

/**
 * Webhook do canal do Darkgram, criado pelo próprio bot na primeira vez
 * (precisa de "Gerenciar Webhooks"). Trocou o canal no painel → cria outro.
 * Sem permissão, devolve null e o post sai pelo bot, como antes.
 */
async function getWebhook(admin: Admin, botToken: string, channelId: string, forceNew = false): Promise<Webhook | null> {
  if (!forceNew) {
    const { data } = await admin.from("darkgram_discord_webhook").select("*").eq("id", true).maybeSingle();
    if (data && data.channel_id === channelId) return { id: data.webhook_id, token: data.webhook_token };
  }
  const response = await fetch(`${API_BASE}/channels/${channelId}/webhooks`, {
    method: "POST",
    headers: { Authorization: `Bot ${botToken}`, "Content-Type": "application/json", "User-Agent": UA },
    body: JSON.stringify({ name: "Darkgram" }),
    cache: "no-store",
  });
  if (!response.ok) {
    console.error("[darkgram] não consegui criar o webhook", response.status, (await response.text()).slice(0, 200));
    return null;
  }
  const created = (await response.json()) as { id: string; token: string };
  await admin
    .from("darkgram_discord_webhook")
    .upsert({ id: true, channel_id: channelId, webhook_id: created.id, webhook_token: created.token });
  return { id: created.id, token: created.token };
}

/**
 * URL pública do avatar do perfil para o Discord. O avatar fica privado no
 * bucket `social`; aqui sai uma cópia (só dele) no bucket público, no mesmo
 * caminho — trocar o avatar gera arquivo e URL novos, então o cache do
 * Discord nunca mostra a foto antiga. NPC sem avatar usa o retrato do Códice.
 */
async function publicAvatarUrl(admin: Admin, avatarPath: string | null, npcId: string | null): Promise<string | undefined> {
  if (avatarPath) {
    const target = `avatars/${avatarPath}`;
    const { data: existing } = await admin.storage.from(PUBLIC_BUCKET).list(target.split("/").slice(0, -1).join("/"), {
      search: target.split("/").pop(),
    });
    if (!existing?.some((f) => f.name === target.split("/").pop())) {
      const { data: blob } = await admin.storage.from(DARKGRAM_BUCKET).download(avatarPath);
      if (!blob) return undefined;
      const { error } = await admin.storage.from(PUBLIC_BUCKET).upload(target, blob, { contentType: blob.type || "image/webp", upsert: true });
      if (error) return undefined;
    }
    return admin.storage.from(PUBLIC_BUCKET).getPublicUrl(target).data.publicUrl;
  }
  if (npcId) {
    const { data: npc } = await admin.from("npcs").select("portrait_path").eq("id", npcId).maybeSingle();
    return npcImageUrl(npc?.portrait_path ?? null) ?? undefined;
  }
  return undefined;
}

/** O Discord recusa nomes de webhook com "discord"/"clyde" e acima de 80 caracteres. */
function webhookUsername(name: string): string {
  const clean = name.replace(/discord/gi, "d1scord").replace(/clyde/gi, "c1yde").trim();
  return (clean || "Darkgram").slice(0, 80);
}

/**
 * Publica um post do Darkgram no canal configurado em Conselho → Bots.
 *
 * Sai pelo webhook com o nome e a foto do personagem. As imagens do post
 * são privadas: vão ANEXADAS (o embed aponta para attachment://), e embeds
 * com a mesma `url` viram galeria. Roda depois da resposta ao usuário;
 * falha só marca o post como 'failed' — o site nunca depende do Discord.
 */
export async function publishDarkgramPost(postId: string, siteUrl: string): Promise<void> {
  const admin = createAdminClient();
  const mark = (patch: { discord_status: string; discord_channel_id?: string; discord_message_id?: string; discord_webhook_id?: string | null }) =>
    admin.from("social_posts").update(patch).eq("id", postId);

  const credentials = getDiscordCredentials();
  const { data: settings } = await admin.from("discord_bot_settings").select("darkgram_channel_id").eq("id", true).maybeSingle();
  const channelId = settings?.darkgram_channel_id;
  if (!credentials || !channelId) {
    await mark({ discord_status: "skipped" });
    return;
  }

  try {
    const { data: post } = await admin.from("social_posts").select("id, caption, created_at, profile_id").eq("id", postId).single();
    if (!post) return;
    const [{ data: profile }, { data: media }] = await Promise.all([
      admin.from("social_profiles").select("handle, display_name, avatar_path, npc_id").eq("id", post.profile_id).single(),
      admin.from("social_post_media").select("storage_path, position").eq("post_id", postId).order("position"),
    ]);
    if (!profile) return;

    // Arquivos baixados uma vez; o FormData é remontado a cada tentativa.
    const files: { bytes: ArrayBuffer; name: string; type: string }[] = [];
    for (const [i, m] of (media ?? []).entries()) {
      const { data: blob } = await admin.storage.from(DARKGRAM_BUCKET).download(m.storage_path);
      if (!blob) continue;
      const ext = m.storage_path.split(".").pop() || "webp";
      files.push({ bytes: await blob.arrayBuffer(), name: `darkgram-${i + 1}.${ext}`, type: blob.type || "image/webp" });
    }
    const avatarUrl = await publicAvatarUrl(admin, profile.avatar_path, profile.npc_id);

    const postUrl = `${siteUrl}/app/darkgram/p/${post.id}`;
    const profileUrl = `${siteUrl}/app/darkgram/u/${profile.handle}`;
    const caption = (post.caption ?? "").trim();
    const embeds = files.map((file, i) => ({
      url: postUrl,
      ...(i === 0
        ? {
            color: EMBED_COLOR,
            author: { name: `@${profile.handle}`, url: profileUrl },
            ...(caption ? { description: caption.length > 1500 ? `${caption.slice(0, 1500)}…` : caption } : {}),
            footer: { text: "Darkgram" },
            timestamp: post.created_at,
          }
        : {}),
      image: { url: `attachment://${file.name}` },
    }));
    const components = [{ type: 1, components: [{ type: 2, style: 5, label: "Ver no Darkgram", url: postUrl }] }];

    function buildForm(extra: Record<string, unknown>) {
      const form = new FormData();
      files.forEach((f, i) => form.append(`files[${i}]`, new Blob([f.bytes], { type: f.type }), f.name));
      form.append(
        "payload_json",
        JSON.stringify({
          embeds,
          components,
          attachments: files.map((f, i) => ({ id: i, filename: f.name })),
          allowed_mentions: { parse: [] },
          ...extra,
        }),
      );
      return form;
    }

    // 1) Webhook com a identidade do personagem (refaz o webhook se foi apagado no Discord).
    let webhook = await getWebhook(admin, credentials.botToken, channelId);
    for (let attempt = 0; webhook && attempt < 2; attempt++) {
      const response = await fetch(`${API_BASE}/webhooks/${webhook.id}/${webhook.token}?wait=true&with_components=true`, {
        method: "POST",
        headers: { "User-Agent": UA },
        body: buildForm({ username: webhookUsername(profile.display_name), ...(avatarUrl ? { avatar_url: avatarUrl } : {}) }),
        cache: "no-store",
      });
      if (response.ok) {
        const sent = (await response.json()) as { id: string };
        await mark({ discord_status: "sent", discord_channel_id: channelId, discord_message_id: sent.id, discord_webhook_id: webhook.id });
        return;
      }
      const body = (await response.text()).slice(0, 200);
      if (response.status === 404 && attempt === 0) {
        webhook = await getWebhook(admin, credentials.botToken, channelId, true);
        continue;
      }
      console.error("[darkgram] webhook recusou o post", response.status, body);
      break;
    }

    // 2) Reserva: pelo bot ("Narrador"), com o autor dentro do embed.
    if (embeds[0]) {
      (embeds[0] as Record<string, unknown>).author = {
        name: `${profile.display_name} (@${profile.handle})`,
        url: profileUrl,
        ...(avatarUrl ? { icon_url: avatarUrl } : {}),
      };
    }
    const response = await fetch(`${API_BASE}/channels/${channelId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bot ${credentials.botToken}`, "User-Agent": UA },
      body: buildForm({}),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Discord ${response.status}: ${(await response.text()).slice(0, 200)}`);
    const sent = (await response.json()) as { id: string };
    await mark({ discord_status: "sent", discord_channel_id: channelId, discord_message_id: sent.id, discord_webhook_id: null });
  } catch (error) {
    console.error("[darkgram] falha ao publicar no Discord", error);
    await mark({ discord_status: "failed" });
  }
}

/** Remove a mensagem espelhada quando o post é apagado no site. */
export async function deleteDarkgramDiscordMessage(channelId: string, messageId: string, webhookId: string | null): Promise<void> {
  const credentials = getDiscordCredentials();
  try {
    if (webhookId) {
      const admin = createAdminClient();
      const { data } = await admin.from("darkgram_discord_webhook").select("webhook_id, webhook_token").eq("id", true).maybeSingle();
      if (data && data.webhook_id === webhookId) {
        const response = await fetch(`${API_BASE}/webhooks/${data.webhook_id}/${data.webhook_token}/messages/${messageId}`, {
          method: "DELETE",
          headers: { "User-Agent": UA },
          cache: "no-store",
        });
        if (response.ok || response.status === 404) return;
      }
    }
    if (!credentials) return;
    // Mensagem do bot, ou de um webhook antigo: o bot apaga (precisa de "Gerenciar Mensagens" no caso do webhook).
    await fetch(`${API_BASE}/channels/${channelId}/messages/${messageId}`, {
      method: "DELETE",
      headers: { Authorization: `Bot ${credentials.botToken}`, "User-Agent": UA },
      cache: "no-store",
    });
  } catch (error) {
    console.error("[darkgram] falha ao apagar mensagem no Discord", error);
  }
}

/** Situação do webhook para o painel do Conselho (sem expor o token). */
export async function getDarkgramWebhookStatus(): Promise<{ channelId: string; updatedAt: string } | null> {
  const admin = createAdminClient();
  const { data } = await admin.from("darkgram_discord_webhook").select("channel_id, updated_at").eq("id", true).maybeSingle();
  return data ? { channelId: data.channel_id, updatedAt: data.updated_at } : null;
}
