"use server";

import { createClient } from "./supabase/server";
import { verifyUpload } from "./darkgram-upload";
import { after } from "next/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDarkgramContext } from "@/lib/darkgram";
import { invalidTrack, trackPattern } from "@/lib/darkgram-spotify";
import {
  ACTIVE_PROFILE_COOKIE,
  DARKGRAM_BUCKET,
  HANDLE_PATTERN,
  MAX_BIO,
  MAX_SUBTITLE,
  MAX_CAPTION,
  MAX_COMMENT,
  MAX_EXTRA_COUNT,
  MAX_LOCATION_NAME,
  MAX_PHOTO_TAGS,
  MAX_POST_IMAGES,
} from "@/lib/darkgram-types";
import { getSiteUrl } from "@/lib/site-url";
import { publishDarkgramPost, publishDarkgramStory, deleteDarkgramDiscordMessage } from "@/lib/discord/darkgram";
import { requireCouncilStaff } from "@/lib/council";
import { getDiscordCredentials } from "@/lib/discord/config";
import { loadBotSettings, loadGuildStructure } from "@/lib/discord/settings";
import { detectImageType } from "@/lib/media";

export interface DarkgramActionState {
  error?: string;
  success?: boolean;
  id?: string;
  handle?: string;
}

const uuid = z.uuid();

async function requireContext() {
  const ctx = await getDarkgramContext();
  if (!ctx) throw new Error("Entre na sua conta da crônica para usar o Darkgram.");
  return ctx;
}

function friendly(error: { message?: string; code?: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.code === "23505") return "Esse @ já está em uso. Escolha outro.";
  if (error.code === "42501") return "Você não pode fazer isso com este perfil.";
  return error.message || fallback;
}

/** Troca o perfil ativo ("Postando como…"). Só aceita perfis que o usuário opera. */
export async function setActiveProfileAction(profileId: string): Promise<DarkgramActionState> {
  const ctx = await requireContext();
  if (!ctx.actable.some((p) => p.id === profileId)) return { error: "Perfil indisponível." };
  (await cookies()).set(ACTIVE_PROFILE_COOKIE, profileId, {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath("/app/darkgram", "layout");
  return { success: true };
}

// ---------------------------------------------------------------
// Perfil
// ---------------------------------------------------------------

const profileSchema = z.object({
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .regex(HANDLE_PATTERN, "O @ precisa ter de 3 a 30 caracteres: letras minúsculas, números, ponto ou _."),
  displayName: z.string().trim().min(1, "O nome é obrigatório.").max(60),
  subtitle: z.string().trim().max(MAX_SUBTITLE).optional(),
  spotifyTrackId: z.string().regex(trackPattern, invalidTrack).nullish(),
  bio: z.string().trim().max(MAX_BIO),
});

/**
 * Cria o perfil de um personagem aprovado (dono) ou de um NPC/estabelecimento (staff).
 * O retrato do personagem vira o avatar inicial (cópia no bucket social,
 * para que os outros membros consigam vê-lo).
 */
export async function createProfileAction(input: {
  characterId?: string;
  npcId?: string;
  locationId?: string;
  other?: boolean;
  handle: string;
  displayName: string;
  subtitle?: string;
  spotifyTrackId?: string | null;
  bio: string;
}): Promise<DarkgramActionState> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const ctx = await requireContext();
  const { characterId, npcId, locationId } = input;
  const other = input.other === true;
  const owners = [characterId, npcId, locationId].filter((id) => id !== undefined);
  if (other ? owners.length !== 0 : owners.length !== 1 || !uuid.safeParse(owners[0]).success) {
    return { error: "Escolha somente um tipo de perfil." };
  }
  if (!characterId && !ctx.isStaff) return { error: "Apenas a equipe pode criar esse perfil." };

  const { data, error } = await ctx.supabase
    .from("social_profiles")
    .insert({
      chronicle_id: ctx.chronicleId,
      character_id: characterId,
      npc_id: npcId,
      location_id: locationId,
      is_other: other,
      handle: parsed.data.handle,
      display_name: parsed.data.displayName,
      subtitle: parsed.data.subtitle || null,
      spotify_track_id: parsed.data.spotifyTrackId,
      bio: parsed.data.bio || null,
      created_by: ctx.userId,
    })
    .select("id, handle")
    .single();
  if (error || !data) return { error: friendly(error, "Não foi possível criar o perfil.") };

  if (characterId) await copyCharacterPortrait(ctx, characterId, data.id);

  // Criar um perfil de estabelecimento ou de outro tipo mantém a identidade atual até a troca explícita.
  if (!locationId && !other) {
    (await cookies()).set(ACTIVE_PROFILE_COOKIE, data.id, {
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  revalidatePath("/app/darkgram", "layout");
  return { success: true, id: data.id, handle: data.handle };
}

async function copyCharacterPortrait(
  ctx: NonNullable<Awaited<ReturnType<typeof getDarkgramContext>>>,
  characterId: string,
  profileId: string,
) {
  try {
    const { data: details } = await ctx.supabase
      .from("character_details")
      .select("portrait_media_id")
      .eq("character_id", characterId)
      .maybeSingle();
    if (!details?.portrait_media_id) return;
    const { data: asset } = await ctx.supabase
      .from("media_assets")
      .select("storage_path")
      .eq("id", details.portrait_media_id)
      .maybeSingle();
    if (!asset?.storage_path) return;
    const { data: blob } = await ctx.supabase.storage.from("media").download(asset.storage_path);
    if (!blob) return;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const type = detectImageType(bytes);
    if (!type) return;
    const path = `${profileId}/avatar-${Date.now().toString(36)}.${type.extension}`;
    const { error } = await ctx.supabase.storage.from(DARKGRAM_BUCKET).upload(path, bytes, { contentType: type.mime });
    if (!error) await ctx.supabase.from("social_profiles").update({ avatar_path: path }).eq("id", profileId);
  } catch {
    // Sem retrato copiado o perfil segue com o monograma — nada a desfazer.
  }
}

export async function updateProfileAction(
  profileId: string,
  input: z.input<typeof profileSchema> & { avatarPath?: string | null },
): Promise<DarkgramActionState> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const ctx = await requireContext();
  const { data: current } = await ctx.supabase.from("social_profiles").select("avatar_path").eq("id", profileId).maybeSingle();
  if (!current) return { error: "Perfil não encontrado." };

  const patch: { handle: string; display_name: string; subtitle?: string | null; spotify_track_id?: string | null; bio: string | null; avatar_path?: string | null } = {
    handle: parsed.data.handle,
    display_name: parsed.data.displayName,
    bio: parsed.data.bio || null,
  };
  if (parsed.data.subtitle !== undefined) patch.subtitle = parsed.data.subtitle || null;
  if (parsed.data.spotifyTrackId !== undefined) patch.spotify_track_id = parsed.data.spotifyTrackId;
  if (input.avatarPath !== undefined) {
    if (input.avatarPath && !input.avatarPath.startsWith(`${profileId}/`)) return { error: "Avatar inválido." };
    patch.avatar_path = input.avatarPath;
  }
  const { error, data } = await ctx.supabase
    .from("social_profiles")
    .update(patch)
    .eq("id", profileId)
    .select("handle")
    .maybeSingle();
  if (error || !data) return { error: friendly(error, "Não foi possível salvar o perfil.") };

  if (input.avatarPath !== undefined && current.avatar_path && current.avatar_path !== input.avatarPath) {
    await ctx.supabase.storage.from(DARKGRAM_BUCKET).remove([current.avatar_path]);
  }
  revalidatePath("/app/darkgram", "layout");
  return { success: true, handle: data.handle };
}

// ---------------------------------------------------------------
// Posts
// ---------------------------------------------------------------

const mediaSchema = z
  .array(z.object({ path: z.string().min(1), width: z.number().int().positive(), height: z.number().int().positive() }))
  .min(1, "Escolha pelo menos uma imagem.")
  .max(MAX_POST_IMAGES, `No máximo ${MAX_POST_IMAGES} imagens.`);

/**
 * As imagens já subiram do navegador direto para o Storage (a RLS só
 * aceita a pasta de um perfil que o usuário opera). Aqui o post e as
 * mídias são gravados juntos (create_social_post) e o espelho no Discord
 * roda depois da resposta.
 */
export async function createPostAction(input: {
  postDate?: string;
  profileId: string;
  caption: string;
  media: { path: string; width: number; height: number }[];
  /** Perfis marcados na foto; o banco confere que o autor segue cada um. */
  tagged?: string[];
  /** Local opcional: um local do Códice (id) ou um nome livre. */
  location?: { id?: string; name?: string } | null;
}): Promise<DarkgramActionState> {
  const media = mediaSchema.safeParse(input.media);
  if (input.postDate !== undefined && !z.iso.datetime().safeParse(input.postDate).success)
    return { error: "Data ou hora inválida." };
  if (!media.success) return { error: media.error.issues[0]?.message };
  const tagged = z
    .array(uuid)
    .max(MAX_PHOTO_TAGS, `Dá para marcar até ${MAX_PHOTO_TAGS} pessoas.`)
    .safeParse(input.tagged ?? []);
  if (!tagged.success) return { error: tagged.error.issues[0]?.message };
  const locationId = input.location?.id && uuid.safeParse(input.location.id).success ? input.location.id : null;
  const locationName = locationId ? null : (input.location?.name ?? "").trim().slice(0, MAX_LOCATION_NAME) || null;
  if (input.caption.length > MAX_CAPTION) return { error: "Legenda longa demais." };
  const ctx = await requireContext();

  try {
    for (const item of media.data) Object.assign(item, await verifyUpload(ctx, input.profileId, item.path, "post"));
  } catch {
    return { error: "Mídia inválida. Confira formato, tamanho e duração e tente novamente." };
  }
  const args = {
    p_profile_id: input.profileId,
    p_caption: input.caption,
    p_media: media.data,
    p_tagged: tagged.data,
    p_location_id: locationId ?? undefined,
    p_location_name: locationName ?? undefined,
  };
  const { data: postId, error } = input.postDate
    ? await ctx.supabase.rpc("create_dated_social_post", { ...args, p_post_date: input.postDate })
    : await ctx.supabase.rpc("create_social_post", args);
  if (error || !postId) {
    await ctx.supabase.storage.from(DARKGRAM_BUCKET).remove(media.data.map((m) => m.path));
    return { error: friendly(error, "Não foi possível publicar.") };
  }

  const siteUrl = await getSiteUrl();
  after(() => publishDarkgramPost(postId, siteUrl));

  revalidatePath("/app/darkgram", "layout");
  return { success: true, id: postId };
}

export async function setPostDateAction(postId: string, previous: string, date: string): Promise<DarkgramActionState> {
  if (!uuid.safeParse(postId).success || !z.iso.datetime({offset:true}).safeParse(previous).success ||
      !z.iso.datetime().safeParse(date).success) return { error: "Data ou hora inválida." };
  const ctx = await requireContext();
  if (!ctx.active || ctx.active.memorial) return { error: "Selecione o perfil da publicação." };
  const { data, error } = await ctx.supabase.from("social_posts").update({ post_date: date })
    .eq("id", postId).eq("profile_id", ctx.active.id).eq("feed_at", previous).select("id").maybeSingle();
  if (error || !data) return { error: "Não foi possível alterar a data. Atualize a página e confira o perfil ativo." };
  revalidatePath("/app/darkgram", "layout");
  return { success: true };
}

export async function setPostPinnedAction(postId: string, pinned: boolean): Promise<DarkgramActionState> {
  if (!uuid.safeParse(postId).success || typeof pinned !== "boolean") return { error: "Publicação inválida." };
  const ctx = await requireContext();
  if (!ctx.active || ctx.active.memorial) return { error: "Selecione o perfil da publicação." };
  const { data, error } = await ctx.supabase
    .from("social_posts")
    .update({ is_pinned: pinned })
    .eq("id", postId)
    .eq("profile_id", ctx.active.id)
    .select("id")
    .maybeSingle();
  if (error || !data) return { error: "Não foi possível alterar a fixação. Confira o perfil ativo." };
  revalidatePath("/app/darkgram", "layout");
  return { success: true };
}

/** Apaga o post (autor ou staff), as imagens e a mensagem espelhada no Discord. */
export async function deletePostAction(postId: string): Promise<DarkgramActionState> {
  const ctx = await requireContext();
  if (ctx.isStaff) ctx.supabase = await createClient(ctx.active?.id, true);
  const { data: post } = await ctx.supabase
    .from("social_posts")
    .select("id, discord_channel_id, discord_message_id, discord_webhook_id")
    .eq("id", postId)
    .maybeSingle();
  if (!post) return { error: "Post não encontrado." };
  const { data: media } = await ctx.supabase.from("social_post_media").select("storage_path").eq("post_id", postId);

  const { error, count } = await ctx.supabase.from("social_posts").delete({ count: "exact" }).eq("id", postId);
  if (error || !count) return { error: friendly(error, "Você não pode apagar este post.") };

  const paths = (media ?? []).map((m) => m.storage_path);
  if (paths.length) await ctx.supabase.storage.from(DARKGRAM_BUCKET).remove(paths);
  if (post.discord_channel_id && post.discord_message_id) {
    const { discord_channel_id, discord_message_id, discord_webhook_id } = post;
    after(() => deleteDarkgramDiscordMessage(discord_channel_id, discord_message_id, discord_webhook_id));
  }
  revalidatePath("/app/darkgram", "layout");
  return { success: true };
}

// ---------------------------------------------------------------
// Curtir, comentar, seguir
// ---------------------------------------------------------------

export async function toggleLikeAction(postId: string, like: boolean): Promise<DarkgramActionState> {
  const ctx = await requireContext();
  if (!ctx.active || ctx.active.memorial) return { error: "Escolha um perfil para curtir." };
  const { error } = like
    ? await ctx.supabase
        .from("social_likes")
        .upsert(
          { post_id: postId, profile_id: ctx.active.id, chronicle_id: ctx.chronicleId },
          { onConflict: "post_id,profile_id", ignoreDuplicates: true },
        )
    : await ctx.supabase.from("social_likes").delete().eq("post_id", postId).eq("profile_id", ctx.active.id);
  if (error) return { error: friendly(error, "Não foi possível curtir.") };
  return { success: true };
}

export async function addCommentAction(postId: string, body: string): Promise<DarkgramActionState> {
  const text = body.trim();
  if (!text) return { error: "Escreva alguma coisa." };
  if (text.length > MAX_COMMENT) return { error: "Comentário longo demais." };
  const ctx = await requireContext();
  if (!ctx.active) return { error: "Escolha um perfil para comentar." };
  const { error } = await ctx.supabase
    .from("social_comments")
    .insert({ post_id: postId, profile_id: ctx.active.id, chronicle_id: ctx.chronicleId, body: text });
  if (error) return { error: friendly(error, "Não foi possível comentar.") };
  revalidatePath(`/app/darkgram/p/${postId}`);
  return { success: true };
}

export async function deleteCommentAction(commentId: string, postId: string): Promise<DarkgramActionState> {
  const ctx = await requireContext();
  const { error, count } = await ctx.supabase.from("social_comments").delete({ count: "exact" }).eq("id", commentId);
  if (error || !count) return { error: friendly(error, "Você não pode apagar este comentário.") };
  revalidatePath(`/app/darkgram/p/${postId}`);
  return { success: true };
}

export async function toggleFollowAction(profileId: string, follow: boolean): Promise<DarkgramActionState> {
  const ctx = await requireContext();
  if (!ctx.active) return { error: "Escolha um perfil para seguir." };
  if (ctx.active.id === profileId) return { error: "Um perfil não segue a si mesmo." };
  const { error } = await ctx.supabase.rpc("dg_change", { op: follow ? "follow" : "cancel", target: profileId });
  if (error) return { error: friendly(error, "Não foi possível seguir.") };
  revalidatePath("/app/darkgram", "layout");
  return { success: true };
}

// ---------------------------------------------------------------
// Números de cenário dos NPCs (só staff; o banco também barra)
// ---------------------------------------------------------------

const displayCount = z.coerce
  .number()
  .int("Use um número inteiro.")
  .min(0, "Use um número a partir de 0.")
  .max(MAX_EXTRA_COUNT, "Número grande demais.");

/**
 * Seguidores e seguindo exibidos no perfil de um NPC. Quem digita pensa no
 * total ("1329 seguidores"); guardamos só o que falta sobre os números
 * reais, então seguir de verdade continua somando.
 */
export async function setNpcProfileCountsAction(
  profileId: string,
  input: { followers: number; following: number },
): Promise<DarkgramActionState> {
  const followers = displayCount.safeParse(input.followers);
  const following = displayCount.safeParse(input.following);
  if (!followers.success) return { error: followers.error.issues[0]?.message };
  if (!following.success) return { error: following.error.issues[0]?.message };
  const ctx = await requireContext();
  if (!ctx.isStaff) return { error: "Só narradores ajustam esses números." };

  const { data: profile } = await ctx.supabase.from("social_profiles").select("id, character_id").eq("id", profileId).maybeSingle();
  if (!profile || profile.character_id) return { error: "Só perfis de NPC, estabelecimento ou outros têm números de cenário." };

  const [realFollowers, realFollowing] = await Promise.all([
    ctx.supabase.from("social_follows").select("follower_id", { count: "exact", head: true }).eq("followed_id", profileId),
    ctx.supabase.from("social_follows").select("followed_id", { count: "exact", head: true }).eq("follower_id", profileId),
  ]);
  const { error } = await ctx.supabase
    .from("social_profiles")
    .update({
      extra_followers: Math.max(0, followers.data - (realFollowers.count ?? 0)),
      extra_following: Math.max(0, following.data - (realFollowing.count ?? 0)),
    })
    .eq("id", profileId);
  if (error) return { error: friendly(error, "Não foi possível salvar os números.") };
  revalidatePath("/app/darkgram", "layout");
  return { success: true };
}

/** Curtidas exibidas num post de NPC (total; guarda a diferença sobre as reais). */
export async function setPostLikesAction(postId: string, total: number): Promise<DarkgramActionState> {
  const parsed = displayCount.safeParse(total);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const ctx = await requireContext();
  if (!ctx.isStaff) return { error: "Só narradores ajustam curtidas." };

  const { data: post } = await ctx.supabase.from("social_posts").select("id, profile_id").eq("id", postId).maybeSingle();
  if (!post) return { error: "Post não encontrado." };
  const { data: author } = await ctx.supabase.from("social_profiles").select("character_id").eq("id", post.profile_id).maybeSingle();
  if (!author || author.character_id) return { error: "Curtidas extras só valem para posts de perfis da equipe." };

  const { count } = await ctx.supabase
    .from("social_likes")
    .select("profile_id", { count: "exact", head: true })
    .eq("post_id", postId);
  const { error } = await ctx.supabase
    .from("social_posts")
    .update({ extra_likes: Math.max(0, parsed.data - (count ?? 0)) })
    .eq("id", postId);
  if (error) return { error: friendly(error, "Não foi possível salvar as curtidas.") };
  revalidatePath("/app/darkgram", "layout");
  return { success: true };
}

// ---------------------------------------------------------------
// Conselho: canal do Discord
// ---------------------------------------------------------------

export async function saveDarkgramChannelAction(kind: "posts" | "stories", channelId: string): Promise<DarkgramActionState> {
  if (kind !== "posts" && kind !== "stories") return { error: "Tipo de canal inválido." };
  if (channelId && !/^\d+$/.test(channelId)) return { error: "Canal inválido." };
  const { supabase } = await requireCouncilStaff();
  if (channelId) {
    const credentials = getDiscordCredentials();
    const settings = await loadBotSettings(supabase);
    if (!credentials || !settings?.guild_id) return { error: "Conecte o servidor do Discord primeiro." };
    try {
      const structure = await loadGuildStructure(credentials, settings.guild_id);
      if (!structure.textChannels.some((c) => c.id === channelId)) return { error: "Canal não encontrado no servidor." };
    } catch {
      return { error: "Não consegui ler o servidor. Tente reconectar." };
    }
  }
  const patch =
    kind === "posts" ? { darkgram_channel_id: channelId || null } : { darkgram_stories_channel_id: channelId || null };
  const { error } = await supabase.from("discord_bot_settings").update(patch).eq("id", true);
  if (error) return { error: "Não foi possível salvar." };
  revalidatePath("/app/conselho/bots");
  return { success: true };
}

// ---------------------------------------------------------------
// Stories (fase 2)
// ---------------------------------------------------------------

/**
 * Story novo: a imagem (9:16) já subiu do navegador para a pasta do perfil.
 * Também dispara a limpeza de stories vencidos (que roda de hora em hora
 * pelo agendador de qualquer jeito — ver darkgram-maintenance.ts).
 */
export async function createStoryAction(input: {
  closeOnly?: boolean;
  profileId: string;
  path: string;
  width: number;
  height: number;
  caption: string;
}): Promise<DarkgramActionState> {
  const ctx = await requireContext();
  const caption = input.caption.trim();
  if (caption.length > 200) return { error: "Legenda longa demais." };
  if (!input.path.startsWith(`${input.profileId}/`)) return { error: "Imagem inválida." };

  try {
    Object.assign(input, await verifyUpload(ctx, input.profileId, input.path, "story"));
  } catch {
    return { error: "Mídia inválida. Confira formato, tamanho e duração e tente novamente." };
  }
  const { data, error } = await ctx.supabase
    .from("social_stories")
    .insert({
      chronicle_id: ctx.chronicleId,
      profile_id: input.profileId,
      storage_path: input.path,
      close_only: input.closeOnly === true,
      width: input.width,
      height: input.height,
      caption: caption || null,
    })
    .select("id")
    .single();
  if (error || !data) {
    await ctx.supabase.storage.from(DARKGRAM_BUCKET).remove([input.path]);
    return { error: friendly(error, "Não foi possível publicar o story.") };
  }

  const siteUrl = await getSiteUrl();
  const storyId = data.id;
  after(async () => {
    if (!input.closeOnly && !ctx.active?.isPrivate) await publishDarkgramStory(storyId, siteUrl);
    await purgeExpiredStories();
  });
  revalidatePath("/app/darkgram", "layout");
  return { success: true, id: data.id };
}

async function purgeExpiredStories() {
  try {
    const { purgeExpiredStories: purge } = await import("@/lib/darkgram-maintenance");
    await purge();
  } catch (error) {
    console.error("[darkgram] limpeza de stories", error);
  }
}

export async function markStorySeenAction(storyId: string): Promise<DarkgramActionState> {
  const ctx = await requireContext();
  if (!ctx.active) return { success: true };
  await ctx.supabase
    .from("social_story_views")
    .upsert(
      { story_id: storyId, viewer_profile_id: ctx.active.id, chronicle_id: ctx.chronicleId },
      { onConflict: "story_id,viewer_profile_id", ignoreDuplicates: true },
    );
  return { success: true };
}

export async function deleteStoryAction(storyId: string): Promise<DarkgramActionState> {
  const ctx = await requireContext();
  if (ctx.isStaff) ctx.supabase = await createClient(ctx.active?.id, true);
  const { data: story } = await ctx.supabase
    .from("social_stories")
    .select("storage_path, discord_channel_id, discord_message_id, discord_webhook_id")
    .eq("id", storyId)
    .maybeSingle();
  if (!story) return { error: "Story não encontrado." };
  const { error, count } = await ctx.supabase.from("social_stories").delete({ count: "exact" }).eq("id", storyId);
  if (error || !count) return { error: friendly(error, "Você não pode apagar este story.") };
  await ctx.supabase.storage.from(DARKGRAM_BUCKET).remove([story.storage_path]);
  if (story.discord_channel_id && story.discord_message_id) {
    const { discord_channel_id, discord_message_id, discord_webhook_id } = story;
    after(() => deleteDarkgramDiscordMessage(discord_channel_id, discord_message_id, discord_webhook_id));
  }
  revalidatePath("/app/darkgram", "layout");
  return { success: true };
}

export async function getStoryViewersAction(storyId: string) {
  const ctx = await requireContext();
  const { getStoryViewers } = await import("@/lib/darkgram");
  const viewers = await getStoryViewers(ctx, storyId);
  return viewers.map((v) => ({
    handle: v.profile.handle,
    displayName: v.profile.displayName,
    avatarUrl: v.profile.avatarUrl,
    memorial: v.profile.memorial,
    viewedAt: v.viewedAt,
  }));
}

// ---------------------------------------------------------------
// Notificações (fase 2)
// ---------------------------------------------------------------

export async function markNotificationsReadAction(): Promise<DarkgramActionState> {
  const ctx = await requireContext();
  if (!ctx.active) return { success: true };
  await ctx.supabase
    .from("social_notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_profile_id", ctx.active.id)
    .is("read_at", null);
  revalidatePath("/app/darkgram", "layout");
  return { success: true };
}

// ---------------------------------------------------------------
// Denúncias (fase 2)
// ---------------------------------------------------------------

const reportSchema = z.object({
  targetKind: z.enum(["post", "comment", "story", "profile"]),
  targetId: uuid,
  reason: z.enum(["ooc", "inappropriate", "harassment", "spam", "other"]),
  details: z.string().trim().max(1000),
});

export async function reportAction(input: z.input<typeof reportSchema>): Promise<DarkgramActionState> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { error: "Denúncia inválida." };
  if (parsed.data.reason === "other" && !parsed.data.details) return { error: "Conte em poucas palavras o que aconteceu." };
  const ctx = await requireContext();
  const { error } = await ctx.supabase.from("social_reports").insert({
    chronicle_id: ctx.chronicleId,
    reporter_id: ctx.userId,
    target_kind: parsed.data.targetKind,
    target_id: parsed.data.targetId,
    reason: parsed.data.reason,
    details: parsed.data.details || null,
  });
  if (error?.code === "23505") return { success: true }; // já havia denúncia aberta desta pessoa
  if (error) return { error: "Não foi possível enviar a denúncia." };
  revalidatePath("/app/conselho/darkgram");
  return { success: true };
}

/**
 * Conselho: resolve a denúncia removendo o conteúdo (post, comentário ou
 * story) ou arquiva sem ação. Perfil denunciado não é apagado por aqui —
 * a staff edita ou fala com o jogador.
 */
export async function resolveReportAction(
  reportId: string,
  action: "remove" | "dismiss",
  note: string,
): Promise<DarkgramActionState> {
  const ctx = await requireContext();
  if (!ctx.isStaff) return { error: "Só narradores moderam o Darkgram." };
  const { data: report } = await ctx.supabase
    .from("social_reports")
    .select("id, target_kind, target_id, status")
    .eq("id", reportId)
    .maybeSingle();
  if (!report || report.status !== "open") return { error: "Denúncia não encontrada ou já resolvida." };

  if (action === "remove") {
    let result: DarkgramActionState = { success: true };
    if (report.target_kind === "post") result = await deletePostAction(report.target_id);
    else if (report.target_kind === "story") result = await deleteStoryAction(report.target_id);
    else if (report.target_kind === "comment") {
      const review = await createClient(ctx.active?.id, true);
      const { error, count } = await review.from("social_comments").delete({ count: "exact" }).eq("id", report.target_id);
      if (!count) return { error: "Comentário indisponível." };
      if (error) result = { error: "Não foi possível remover o comentário." };
    }
    // Já removido por outro caminho: segue e fecha a denúncia.
    if (result.error && !/não encontrad/i.test(result.error)) return result;
  }

  const now = new Date().toISOString();
  const resolution = note.trim().slice(0, 500) || null;
  // Fecha também as outras denúncias abertas sobre o mesmo alvo.
  const { error } = await ctx.supabase
    .from("social_reports")
    .update({
      status: action === "remove" ? "resolved" : "dismissed",
      resolution,
      resolved_by: ctx.userId,
      resolved_at: now,
    })
    .eq("target_kind", report.target_kind)
    .eq("target_id", report.target_id)
    .eq("status", "open");
  if (error) return { error: "Não foi possível fechar a denúncia." };
  revalidatePath("/app/conselho/darkgram");
  return { success: true };
}

// ---------------------------------------------------------------
// Autocompletar @ (fase 3)
// ---------------------------------------------------------------

export async function suggestMentionsAction(q: string) {
  const ctx = await requireContext();
  const { suggestMentions } = await import("@/lib/darkgram");
  const profiles = await suggestMentions(ctx, q.slice(0, 30));
  return profiles.map((p) => ({
    id: p.id,
    handle: p.handle,
    displayName: p.displayName,
    avatarUrl: p.avatarUrl,
    memorial: p.memorial,
  }));
}

export async function changeNetwork(actor: string, op: string, target?: string, members?: string[]) {
  const ctx = await requireContext();
  if (ctx.active?.id !== actor || ctx.active.memorial) return "Perfil alterado. Recarregue a página.";
  const { error } = await ctx.supabase.rpc("dg_change", { op, target, members });
  if (error) return "Não foi possível salvar. Tente novamente.";
  revalidatePath("/app/darkgram", "layout");
  return null;
}
