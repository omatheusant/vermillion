import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_CHRONICLE_SLUG } from "@/lib/characters";
import { npcImageUrl } from "@/lib/npc-groups";
import { DARKGRAM_BUCKET, ACTIVE_PROFILE_COOKIE, type DarkgramComment, type DarkgramPost, type DarkgramProfile } from "@/lib/darkgram-types";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** URLs assinadas valem 1 h: o feed pode ficar aberto sem imagens quebrarem. */
const SIGNED_TTL = 60 * 60;

type ProfileRow = {
  id: string;
  handle: string;
  display_name: string;
  bio: string | null;
  avatar_path: string | null;
  character_id: string | null;
  npc_id: string | null;
};

const PROFILE_COLUMNS = "id, handle, display_name, bio, avatar_path, character_id, npc_id";

async function signPaths(supabase: Supabase, paths: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter(Boolean))];
  if (unique.length === 0) return new Map();
  const { data } = await supabase.storage.from(DARKGRAM_BUCKET).createSignedUrls(unique, SIGNED_TTL);
  const map = new Map<string, string>();
  for (const d of data ?? []) if (d.path && d.signedUrl) map.set(d.path, d.signedUrl);
  return map;
}

/**
 * Monta os perfis com avatar e selos: avatar próprio (bucket social) ou,
 * na falta, o retrato do personagem/NPC. Personagem arquivado = memorial.
 */
async function hydrateProfiles(supabase: Supabase, rows: ProfileRow[]): Promise<DarkgramProfile[]> {
  if (rows.length === 0) return [];
  const npcIds = rows.map((r) => r.npc_id).filter((id): id is string => !!id);

  const [meta, npcs, avatarUrls, clans] = await Promise.all([
    // memorial + clã via função (a RLS de characters não mostra a ficha de outro jogador)
    supabase.rpc("darkgram_profile_meta", { p_profile_ids: rows.map((r) => r.id) }).then((r) => r.data ?? []),
    npcIds.length
      ? supabase.from("npcs").select("id, role, portrait_path").in("id", npcIds).then((r) => r.data ?? [])
      : Promise.resolve([]),
    signPaths(
      supabase,
      rows.map((r) => r.avatar_path ?? ""),
    ),
    supabase.from("reference_clans").select("id, name").then((r) => r.data ?? []),
  ]);

  const clanName = new Map(clans.map((c) => [c.id, c.name]));
  const metaById = new Map(meta.map((m) => [m.profile_id, m]));
  const npcById = new Map(npcs.map((n) => [n.id, n]));

  return rows.map((r) => {
    const m = metaById.get(r.id);
    const npc = r.npc_id ? npcById.get(r.npc_id) : undefined;
    // Avatar próprio; NPC sem avatar usa o retrato público do Códice.
    const fallback = r.npc_id ? npcImageUrl(npc?.portrait_path ?? null) : null;
    return {
      id: r.id,
      handle: r.handle,
      displayName: r.display_name,
      bio: r.bio,
      avatarUrl: (r.avatar_path && avatarUrls.get(r.avatar_path)) || fallback,
      avatarPath: r.avatar_path,
      kind: r.npc_id ? "npc" : "character",
      subtitle: r.npc_id ? (npc?.role ?? "NPC") : m?.clan_id ? (clanName.get(m.clan_id) ?? null) : null,
      memorial: m?.memorial ?? false,
      characterId: r.character_id,
      npcId: r.npc_id,
    } satisfies DarkgramProfile;
  });
}

// ---------------------------------------------------------------
// Contexto: quem está logado e como quem pode agir
// ---------------------------------------------------------------

export interface DarkgramContext {
  supabase: Supabase;
  userId: string;
  chronicleId: string;
  isStaff: boolean;
  /** Perfis que este usuário opera (personagens ativos + NPCs, se staff). */
  actable: DarkgramProfile[];
  active: DarkgramProfile | null;
  /** Personagens aprovados do usuário que ainda não têm perfil. */
  pendingCharacters: { id: string; name: string }[];
}

export const getDarkgramContext = cache(async (): Promise<DarkgramContext | null> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data: chronicle } = await supabase.from("chronicles").select("id").eq("slug", DEFAULT_CHRONICLE_SLUG).maybeSingle();
  if (!chronicle) return null;

  const { data: membership } = await supabase
    .from("chronicle_memberships")
    .select("role")
    .eq("chronicle_id", chronicle.id)
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (!membership) return null;
  const isStaff = membership.role === "storyteller" || membership.role === "admin";

  const { data: myCharacters } = await supabase
    .from("characters")
    .select("id, name, status")
    .eq("owner_id", auth.user.id)
    .eq("chronicle_id", chronicle.id)
    .in("status", ["approved", "published"]);
  const activeCharacterIds = (myCharacters ?? []).map((c) => c.id);

  const [characterProfiles, npcProfiles] = await Promise.all([
    activeCharacterIds.length
      ? supabase.from("social_profiles").select(PROFILE_COLUMNS).in("character_id", activeCharacterIds).then((r) => r.data ?? [])
      : Promise.resolve([] as ProfileRow[]),
    isStaff
      ? supabase.from("social_profiles").select(PROFILE_COLUMNS).not("npc_id", "is", null).order("display_name").then((r) => r.data ?? [])
      : Promise.resolve([] as ProfileRow[]),
  ]);

  const actable = await hydrateProfiles(supabase, [...characterProfiles, ...npcProfiles]);
  const withProfile = new Set(characterProfiles.map((p) => p.character_id));
  const pendingCharacters = (myCharacters ?? []).filter((c) => !withProfile.has(c.id)).map((c) => ({ id: c.id, name: c.name }));

  const cookieStore = await cookies();
  const wanted = cookieStore.get(ACTIVE_PROFILE_COOKIE)?.value;
  const active = actable.find((p) => p.id === wanted) ?? actable[0] ?? null;

  return { supabase, userId: auth.user.id, chronicleId: chronicle.id, isStaff, actable, active, pendingCharacters };
});

// ---------------------------------------------------------------
// Posts
// ---------------------------------------------------------------

type PostRow = { id: string; profile_id: string; caption: string | null; created_at: string };

async function hydratePosts(ctx: DarkgramContext, rows: PostRow[]): Promise<DarkgramPost[]> {
  if (rows.length === 0) return [];
  const { supabase } = ctx;
  const ids = rows.map((r) => r.id);
  const profileIds = [...new Set(rows.map((r) => r.profile_id))];

  const [media, likes, comments, profileRows] = await Promise.all([
    supabase.from("social_post_media").select("post_id, position, storage_path, width, height").in("post_id", ids).order("position"),
    supabase.from("social_likes").select("post_id, profile_id").in("post_id", ids),
    supabase.from("social_comments").select("post_id").in("post_id", ids),
    supabase.from("social_profiles").select(PROFILE_COLUMNS).in("id", profileIds),
  ]);

  const urls = await signPaths(
    supabase,
    (media.data ?? []).map((m) => m.storage_path),
  );
  const authors = new Map((await hydrateProfiles(supabase, profileRows.data ?? [])).map((p) => [p.id, p]));
  const activeId = ctx.active?.id;
  const actableIds = new Set(ctx.actable.map((p) => p.id));

  return rows
    .filter((r) => authors.has(r.profile_id))
    .map((r) => {
      const postLikes = (likes.data ?? []).filter((l) => l.post_id === r.id);
      return {
        id: r.id,
        caption: r.caption,
        createdAt: r.created_at,
        author: authors.get(r.profile_id)!,
        media: (media.data ?? [])
          .filter((m) => m.post_id === r.id)
          .map((m) => ({ url: urls.get(m.storage_path) ?? "", width: m.width, height: m.height })),
        likeCount: postLikes.length,
        likedByActive: !!activeId && postLikes.some((l) => l.profile_id === activeId),
        commentCount: (comments.data ?? []).filter((c) => c.post_id === r.id).length,
        canDelete: actableIds.has(r.profile_id) || ctx.isStaff,
      } satisfies DarkgramPost;
    });
}

export const FEED_PAGE = 12;

/**
 * Feed: posts de quem o perfil ativo segue + os dele. Sem perfil ativo (ou
 * sem seguir ninguém ainda), cai para todos os posts da crônica.
 */
export async function getFeed(ctx: DarkgramContext, before?: string) {
  let authorIds: string[] | null = null;
  if (ctx.active) {
    const { data: follows } = await ctx.supabase.from("social_follows").select("followed_id").eq("follower_id", ctx.active.id);
    if (follows && follows.length > 0) authorIds = [ctx.active.id, ...follows.map((f) => f.followed_id)];
  }
  let query = ctx.supabase
    .from("social_posts")
    .select("id, profile_id, caption, created_at")
    .eq("chronicle_id", ctx.chronicleId)
    .order("created_at", { ascending: false })
    .limit(FEED_PAGE + 1);
  if (authorIds) query = query.in("profile_id", authorIds);
  if (before) query = query.lt("created_at", before);
  const { data } = await query;
  const rows = data ?? [];
  return {
    posts: await hydratePosts(ctx, rows.slice(0, FEED_PAGE)),
    nextCursor: rows.length > FEED_PAGE ? rows[FEED_PAGE - 1].created_at : null,
    following: authorIds !== null,
  };
}

/** Explorar: grade com todos os posts (só a primeira imagem). */
export async function getExplore(ctx: DarkgramContext, limit = 60) {
  const { data } = await ctx.supabase
    .from("social_posts")
    .select("id, profile_id, caption, created_at")
    .eq("chronicle_id", ctx.chronicleId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return hydratePosts(ctx, data ?? []);
}

export async function getPost(ctx: DarkgramContext, id: string): Promise<{ post: DarkgramPost; comments: DarkgramComment[] } | null> {
  const { data } = await ctx.supabase.from("social_posts").select("id, profile_id, caption, created_at").eq("id", id).maybeSingle();
  if (!data) return null;
  const [post] = await hydratePosts(ctx, [data]);
  if (!post) return null;

  const { data: commentRows } = await ctx.supabase
    .from("social_comments")
    .select("id, profile_id, body, created_at")
    .eq("post_id", id)
    .order("created_at", { ascending: true });
  const authorRows = await ctx.supabase
    .from("social_profiles")
    .select(PROFILE_COLUMNS)
    .in("id", [...new Set((commentRows ?? []).map((c) => c.profile_id))]);
  const authors = new Map((await hydrateProfiles(ctx.supabase, authorRows.data ?? [])).map((p) => [p.id, p]));
  const actableIds = new Set(ctx.actable.map((p) => p.id));

  return {
    post,
    comments: (commentRows ?? [])
      .filter((c) => authors.has(c.profile_id))
      .map((c) => ({
        id: c.id,
        body: c.body,
        createdAt: c.created_at,
        author: authors.get(c.profile_id)!,
        canDelete: actableIds.has(c.profile_id) || actableIds.has(post.author.id) || ctx.isStaff,
      })),
  };
}

// ---------------------------------------------------------------
// Perfis
// ---------------------------------------------------------------

export async function getProfileByHandle(ctx: DarkgramContext, handle: string) {
  const { data } = await ctx.supabase.from("social_profiles").select(PROFILE_COLUMNS).eq("handle", handle.toLowerCase()).maybeSingle();
  if (!data) return null;
  const [profile] = await hydrateProfiles(ctx.supabase, [data]);

  const [posts, followers, following, isFollowing, publicLink] = await Promise.all([
    ctx.supabase.from("social_posts").select("id, profile_id, caption, created_at").eq("profile_id", data.id).order("created_at", { ascending: false }),
    ctx.supabase.from("social_follows").select("follower_id", { count: "exact", head: true }).eq("followed_id", data.id),
    ctx.supabase.from("social_follows").select("followed_id", { count: "exact", head: true }).eq("follower_id", data.id),
    ctx.active
      ? ctx.supabase.from("social_follows").select("follower_id").eq("follower_id", ctx.active.id).eq("followed_id", data.id).maybeSingle()
      : Promise.resolve({ data: null }),
    data.npc_id
      ? ctx.supabase.from("npcs").select("slug, status").eq("id", data.npc_id).maybeSingle()
      : ctx.supabase.from("public_characters").select("slug").eq("id", data.character_id!).maybeSingle(),
  ]);

  const link = publicLink.data as { slug: string | null; status?: string } | null;
  const codexHref = data.npc_id
    ? link?.status === "published" && link.slug
      ? `/codice/npcs/${link.slug}`
      : null
    : link?.slug
      ? `/codice/condenados/${link.slug}`
      : null;

  return {
    profile,
    posts: await hydratePosts(ctx, posts.data ?? []),
    followerCount: followers.count ?? 0,
    followingCount: following.count ?? 0,
    isFollowing: !!isFollowing.data,
    isOwn: ctx.actable.some((p) => p.id === data.id),
    codexHref,
  };
}

export async function searchProfiles(ctx: DarkgramContext, q: string): Promise<DarkgramProfile[]> {
  const term = q.trim().replace(/[%_,()]/g, "");
  let query = ctx.supabase.from("social_profiles").select(PROFILE_COLUMNS).eq("chronicle_id", ctx.chronicleId).order("display_name").limit(40);
  if (term) query = query.or(`handle.ilike.%${term}%,display_name.ilike.%${term}%`);
  const { data } = await query;
  return hydrateProfiles(ctx.supabase, data ?? []);
}

/** NPCs ainda sem perfil (para a staff criar). */
export async function getNpcsWithoutProfile(ctx: DarkgramContext) {
  if (!ctx.isStaff) return [];
  const [{ data: npcs }, { data: taken }] = await Promise.all([
    ctx.supabase.from("npcs").select("id, name").order("name"),
    ctx.supabase.from("social_profiles").select("npc_id").not("npc_id", "is", null),
  ]);
  const used = new Set((taken ?? []).map((t) => t.npc_id));
  return (npcs ?? []).filter((n) => !used.has(n.id));
}
