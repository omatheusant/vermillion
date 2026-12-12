import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getDiscordCredentials } from "./config";
import { DARKGRAM_BUCKET } from "@/lib/darkgram-types";
import { npcImageUrl } from "@/lib/npc-groups";

const API_BASE = "https://discord.com/api/v10";
const EMBED_COLOR = 0x941d36; // carmesim do Vermillion

/**
 * Publica um post do Darkgram no canal configurado no painel do Conselho.
 *
 * As imagens do Darkgram são privadas (só membros), então o Discord não
 * consegue buscá-las por URL: o bot ANEXA os arquivos à mensagem e o embed
 * aponta para `attachment://`. Embeds com a mesma `url` viram uma galeria.
 * Roda depois da resposta ao usuário (after()); qualquer falha só marca o
 * post como 'failed' — o post no site nunca depende do Discord.
 */
export async function publishDarkgramPost(postId: string, siteUrl: string): Promise<void> {
  const admin = createAdminClient();
  const mark = (patch: { discord_status: string; discord_channel_id?: string; discord_message_id?: string }) =>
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

    const form = new FormData();
    const attachments: { id: number; filename: string }[] = [];
    let fileIndex = 0;

    async function attach(bytes: ArrayBuffer, filename: string, type: string) {
      form.append(`files[${fileIndex}]`, new Blob([bytes], { type }), filename);
      attachments.push({ id: fileIndex, filename });
      fileIndex++;
      return `attachment://${filename}`;
    }

    const imageRefs: string[] = [];
    for (const [i, m] of (media ?? []).entries()) {
      const { data: blob } = await admin.storage.from(DARKGRAM_BUCKET).download(m.storage_path);
      if (!blob) continue;
      const ext = m.storage_path.split(".").pop() || "webp";
      imageRefs.push(await attach(await blob.arrayBuffer(), `darkgram-${i + 1}.${ext}`, blob.type || "image/webp"));
    }

    let avatarRef: string | undefined;
    if (profile.avatar_path) {
      const { data: blob } = await admin.storage.from(DARKGRAM_BUCKET).download(profile.avatar_path);
      if (blob) avatarRef = await attach(await blob.arrayBuffer(), `avatar.${profile.avatar_path.split(".").pop() || "webp"}`, blob.type || "image/webp");
    } else if (profile.npc_id) {
      const { data: npc } = await admin.from("npcs").select("portrait_path").eq("id", profile.npc_id).maybeSingle();
      avatarRef = npcImageUrl(npc?.portrait_path ?? null) ?? undefined; // bucket público: URL direta
    }

    const postUrl = `${siteUrl}/app/darkgram/p/${post.id}`;
    const caption = (post.caption ?? "").trim();
    const embeds = imageRefs.map((ref, i) => ({
      url: postUrl,
      ...(i === 0
        ? {
            color: EMBED_COLOR,
            author: { name: `${profile.display_name} (@${profile.handle})`, url: postUrl, ...(avatarRef ? { icon_url: avatarRef } : {}) },
            ...(caption ? { description: caption.length > 1500 ? `${caption.slice(0, 1500)}…` : caption } : {}),
            footer: { text: "Darkgram" },
            timestamp: post.created_at,
          }
        : {}),
      image: { url: ref },
    }));

    const payload = {
      embeds,
      attachments,
      components: [
        { type: 1, components: [{ type: 2, style: 5, label: "Ver no Darkgram", url: postUrl }] },
      ],
      allowed_mentions: { parse: [] },
    };
    form.append("payload_json", JSON.stringify(payload));

    const response = await fetch(`${API_BASE}/channels/${channelId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bot ${credentials.botToken}`, "User-Agent": "DiscordBot (https://github.com, 1.0)" },
      body: form,
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Discord ${response.status}: ${(await response.text()).slice(0, 200)}`);
    const sent = (await response.json()) as { id: string };
    await mark({ discord_status: "sent", discord_channel_id: channelId, discord_message_id: sent.id });
  } catch (error) {
    console.error("[darkgram] falha ao publicar no Discord", error);
    await mark({ discord_status: "failed" });
  }
}

/** Remove a mensagem espelhada quando o post é apagado no site. */
export async function deleteDarkgramDiscordMessage(channelId: string, messageId: string): Promise<void> {
  const credentials = getDiscordCredentials();
  if (!credentials) return;
  try {
    await fetch(`${API_BASE}/channels/${channelId}/messages/${messageId}`, {
      method: "DELETE",
      headers: { Authorization: `Bot ${credentials.botToken}`, "User-Agent": "DiscordBot (https://github.com, 1.0)" },
      cache: "no-store",
    });
  } catch (error) {
    console.error("[darkgram] falha ao apagar mensagem no Discord", error);
  }
}
