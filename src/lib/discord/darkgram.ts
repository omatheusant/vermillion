import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getDiscordCredentials } from "./config";
import { DARKGRAM_BUCKET } from "@/lib/darkgram-types";
import { locationImageUrl } from "@/lib/location-categories";
import { npcImageUrl } from "@/lib/npc-groups";

const API_BASE = "https://discord.com/api/v10";
const EMBED_COLOR = 0x941d36; // carmesim do Vermillion
const PUBLIC_BUCKET = "darkgram-public";
const UA = "DiscordBot (https://github.com, 1.0)";

type Admin = ReturnType<typeof createAdminClient>;
type Webhook = { id: string; token: string };

/**
 * Webhook de um canal do Darkgram (posts e stories podem ter canais
 * diferentes; canal igual = mesmo webhook), criado pelo próprio bot na
 * primeira vez (precisa de "Gerenciar Webhooks"). Sem permissão, devolve
 * null e a mensagem sai pelo bot.
 */
async function getWebhook(admin: Admin, botToken: string, channelId: string, forceNew = false): Promise<Webhook | null> {
  if (!forceNew) {
    const { data } = await admin.from("darkgram_discord_webhook").select("*").eq("channel_id", channelId).maybeSingle();
    if (data) return { id: data.webhook_id, token: data.webhook_token };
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
    .upsert({ channel_id: channelId, webhook_id: created.id, webhook_token: created.token }, { onConflict: "channel_id" });
  return { id: created.id, token: created.token };
}

/**
 * URL pública do avatar do perfil para o Discord. O avatar fica privado no
 * bucket `social`; aqui sai uma cópia (só dele) no bucket público, no mesmo
 * caminho — trocar o avatar gera arquivo e URL novos, então o cache do
 * Discord nunca mostra a foto antiga. NPC sem avatar usa o retrato do Códice.
 */
async function publicAvatarUrl(admin: Admin, avatarPath: string | null, npcId: string | null, locationId: string | null): Promise<string | undefined> {
  if (avatarPath) {
    const target = `avatars/${avatarPath}`;
    const { data: existing } = await admin.storage.from(PUBLIC_BUCKET).list(target.split("/").slice(0, -1).join("/"), {
      search: target.split("/").pop(),
    });
    if (!existing?.some((f) => f.name === target.split("/").pop())) {
      const { data: blob } = await admin.storage.from(DARKGRAM_BUCKET).download(avatarPath);
      if (!blob) return undefined;
      const { error } = await admin.storage
        .from(PUBLIC_BUCKET)
        .upload(target, blob, { contentType: blob.type || "image/webp", upsert: true });
      if (error) return undefined;
    }
    return admin.storage.from(PUBLIC_BUCKET).getPublicUrl(target).data.publicUrl;
  }
  if (locationId) {
    const { data } = await admin.from("locations").select("cover_path").eq("id", locationId).eq("status", "published").maybeSingle();
    return locationImageUrl(data?.cover_path) ?? undefined;
  }
  if (npcId) {
    const { data: npc } = await admin.from("npcs").select("portrait_path").eq("id", npcId).maybeSingle();
    return npcImageUrl(npc?.portrait_path ?? null) ?? undefined;
  }
  return undefined;
}

/** O Discord recusa nomes de webhook com "discord"/"clyde" e acima de 80 caracteres. */
function webhookUsername(name: string): string {
  const clean = name
    .replace(/discord/gi, "d1scord")
    .replace(/clyde/gi, "c1yde")
    .trim();
  return (clean || "Darkgram").slice(0, 80);
}

type DiscordFile = { bytes: ArrayBuffer; name: string; type: string };
type Embed = Record<string, unknown>;
type Sent = { channelId: string; messageId: string; webhookId: string | null };
type Profile = { handle: string; display_name: string; avatar_path: string | null; npc_id: string | null; location_id: string | null };

async function downloadFiles(admin: Admin, paths: string[], prefix: string): Promise<DiscordFile[]> {
  const files: DiscordFile[] = [];
  for (const [i, path] of paths.entries()) {
    const { data: blob } = await admin.storage.from(DARKGRAM_BUCKET).download(path);
    if (!blob) continue;
    const ext = path.split(".").pop() || "webp";
    files.push({ bytes: await blob.arrayBuffer(), name: `${prefix}-${i + 1}.${ext}`, type: blob.type || "image/webp" });
  }
  return files;
}

/**
 * Envia ao canal com o nome e a foto do personagem (webhook). As imagens
 * são privadas: vão ANEXADAS (o embed aponta para attachment://). Sem
 * webhook, sai pelo bot com o autor dentro do primeiro embed.
 */
async function sendAsCharacter(
  admin: Admin,
  botToken: string,
  channelId: string,
  input: { profile: Profile; profileUrl: string; files: DiscordFile[]; embeds: Embed[]; linkUrl: string },
): Promise<Sent> {
  const { profile, profileUrl, files, embeds, linkUrl } = input;
  const avatarUrl = await publicAvatarUrl(admin, profile.avatar_path, profile.npc_id, profile.location_id);
  const components = [{ type: 1, components: [{ type: 2, style: 5, label: "Ver no Darkgram", url: linkUrl }] }];

  // O FormData é remontado a cada tentativa.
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
  let webhook = await getWebhook(admin, botToken, channelId);
  for (let attempt = 0; webhook && attempt < 2; attempt++) {
    const response = await fetch(`${API_BASE}/webhooks/${webhook.id}/${webhook.token}?wait=true&with_components=true`, {
      method: "POST",
      headers: { "User-Agent": UA },
      body: buildForm({ username: webhookUsername(profile.display_name), ...(avatarUrl ? { avatar_url: avatarUrl } : {}) }),
      cache: "no-store",
    });
    if (response.ok) {
      const sent = (await response.json()) as { id: string };
      return { channelId, messageId: sent.id, webhookId: webhook.id };
    }
    const body = (await response.text()).slice(0, 200);
    if (response.status === 404 && attempt === 0) {
      webhook = await getWebhook(admin, botToken, channelId, true);
      continue;
    }
    console.error("[darkgram] webhook recusou a mensagem", response.status, body);
    break;
  }

  // 2) Reserva: pelo bot ("Narrador"), com o autor dentro do embed.
  if (embeds[0]) {
    embeds[0].author = {
      name: `${profile.display_name} (@${profile.handle})`,
      url: profileUrl,
      ...(avatarUrl ? { icon_url: avatarUrl } : {}),
    };
  }
  const response = await fetch(`${API_BASE}/channels/${channelId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bot ${botToken}`, "User-Agent": UA },
    body: buildForm({}),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Discord ${response.status}: ${(await response.text()).slice(0, 200)}`);
  const sent = (await response.json()) as { id: string };
  return { channelId, messageId: sent.id, webhookId: null };
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

type DiscordMirrorPatch = {
  discord_status: string;
  discord_channel_id?: string;
  discord_message_id?: string;
  discord_webhook_id?: string | null;
};

function sentPatch(sent: Sent): DiscordMirrorPatch {
  return {
    discord_status: "sent",
    discord_channel_id: sent.channelId,
    discord_message_id: sent.messageId,
    discord_webhook_id: sent.webhookId,
  };
}

/**
 * Publica um post do Darkgram no canal de posts (Conselho → Bots).
 * Embeds com a mesma `url` viram galeria. Roda depois da resposta ao
 * usuário; falha só marca o post como 'failed' — o site nunca depende do Discord.
 */
export async function publishDarkgramPost(postId: string, siteUrl: string): Promise<void> {
  const admin = createAdminClient();
  const mark = (patch: DiscordMirrorPatch) => admin.from("social_posts").update(patch).eq("id", postId);

  const credentials = getDiscordCredentials();
  const { data: settings } = await admin.from("discord_bot_settings").select("darkgram_channel_id").eq("id", true).maybeSingle();
  const channelId = settings?.darkgram_channel_id;
  if (!credentials || !channelId) {
    await mark({ discord_status: "skipped" });
    return;
  }

  try {
    const { data: post } = await admin
      .from("social_posts")
      .select("id, caption, created_at, profile_id, location_id, location_name")
      .eq("id", postId)
      .single();
    if (!post) return;
    const { data: location } = post.location_id
      ? await admin.from("locations").select("name").eq("id", post.location_id).maybeSingle()
      : { data: null };
    const locationName = location?.name ?? post.location_name;
    const [{ data: profile }, { data: media }] = await Promise.all([
      admin
        .from("social_profiles")
        .select("handle, display_name, avatar_path, npc_id, location_id, is_private")
        .eq("id", post.profile_id)
        .single(),
      admin.from("social_post_media").select("storage_path, position").eq("post_id", postId).order("position"),
    ]);
    if (!profile || profile.is_private) return;

    if (media?.some((m) => /\.(mp4|webm)$/i.test(m.storage_path))) return;
    const files = await downloadFiles(
      admin,
      (media ?? []).map((m) => m.storage_path),
      "darkgram",
    );
    const postUrl = `${siteUrl}/app/darkgram/p/${post.id}`;
    const profileUrl = `${siteUrl}/app/darkgram/u/${profile.handle}`;
    const caption = (post.caption ?? "").trim();
    const embeds: Embed[] = files.map((file, i) => ({
      url: postUrl,
      ...(i === 0
        ? {
            color: EMBED_COLOR,
            author: { name: `@${profile.handle}`, url: profileUrl },
            ...(caption ? { description: truncate(caption, 1500) } : {}),
            footer: { text: locationName ? `Darkgram · 📍 ${locationName}` : "Darkgram" },
            timestamp: post.created_at,
          }
        : {}),
      image: { url: `attachment://${file.name}` },
    }));

    const sent = await sendAsCharacter(admin, credentials.botToken, channelId, {
      profile,
      profileUrl,
      files,
      embeds,
      linkUrl: postUrl,
    });
    await mark(sentPatch(sent));
  } catch (error) {
    console.error("[darkgram] falha ao publicar no Discord", error);
    await mark({ discord_status: "failed" });
  }
}

/**
 * Publica um story no canal de stories (separado do de posts). O link leva
 * ao feed, onde fica a bandeja de stories. A mensagem é apagada quando o
 * story é apagado ou vence (na limpeza).
 */
export async function publishDarkgramStory(storyId: string, siteUrl: string): Promise<void> {
  const admin = createAdminClient();
  const mark = (patch: DiscordMirrorPatch) => admin.from("social_stories").update(patch).eq("id", storyId);

  const credentials = getDiscordCredentials();
  const { data: settings } = await admin
    .from("discord_bot_settings")
    .select("darkgram_stories_channel_id")
    .eq("id", true)
    .maybeSingle();
  const channelId = settings?.darkgram_stories_channel_id;
  if (!credentials || !channelId) {
    await mark({ discord_status: "skipped" });
    return;
  }

  try {
    const { data: story } = await admin
      .from("social_stories")
      .select("id, caption, created_at, expires_at, profile_id, storage_path, close_only")
      .eq("id", storyId)
      .single();
    if (!story || story.close_only || /\.(mp4|webm)$/i.test(story.storage_path)) return;
    const { data: profile } = await admin
      .from("social_profiles")
      .select("handle, display_name, avatar_path, npc_id, location_id, is_private")
      .eq("id", story.profile_id)
      .single();
    if (!profile || profile.is_private) return;

    const files = await downloadFiles(admin, [story.storage_path], "story");
    if (files.length === 0) throw new Error("imagem do story não encontrada");
    const feedUrl = `${siteUrl}/app/darkgram`;
    const profileUrl = `${siteUrl}/app/darkgram/u/${profile.handle}`;
    const caption = (story.caption ?? "").trim();
    const expiresUnix = Math.floor(new Date(story.expires_at).getTime() / 1000);
    const embeds: Embed[] = [
      {
        color: EMBED_COLOR,
        author: { name: `@${profile.handle} · story`, url: profileUrl },
        description: [caption, `*Some <t:${expiresUnix}:R>*`].filter(Boolean).join("\n\n"),
        image: { url: `attachment://${files[0].name}` },
        footer: { text: "Darkgram · Story" },
        timestamp: story.created_at,
      },
    ];

    const sent = await sendAsCharacter(admin, credentials.botToken, channelId, {
      profile,
      profileUrl,
      files,
      embeds,
      linkUrl: feedUrl,
    });
    await mark(sentPatch(sent));
  } catch (error) {
    console.error("[darkgram] falha ao publicar story no Discord", error);
    await mark({ discord_status: "failed" });
  }
}

/** Remove a mensagem espelhada quando o post é apagado no site. */
export async function deleteDarkgramDiscordMessage(
  channelId: string,
  messageId: string,
  webhookId: string | null,
): Promise<void> {
  const credentials = getDiscordCredentials();
  try {
    if (webhookId) {
      const admin = createAdminClient();
      const { data } = await admin
        .from("darkgram_discord_webhook")
        .select("webhook_id, webhook_token")
        .eq("webhook_id", webhookId)
        .maybeSingle();
      if (data) {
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

/** Quando o webhook de cada canal foi criado, para o painel do Conselho (sem expor o token). */
export async function getDarkgramWebhookStatus(channelIds: string[]): Promise<Map<string, string>> {
  const ids = channelIds.filter(Boolean);
  if (ids.length === 0) return new Map();
  const admin = createAdminClient();
  const { data } = await admin.from("darkgram_discord_webhook").select("channel_id, updated_at").in("channel_id", ids);
  return new Map((data ?? []).map((row) => [row.channel_id, row.updated_at]));
}
