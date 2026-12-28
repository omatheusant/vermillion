import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createClient, getRequestUser } from "@/lib/supabase/server";
import { DEFAULT_CHRONICLE_SLUG } from "@/lib/characters";
import { locationImageUrl } from "@/lib/location-categories";
import { npcImageUrl } from "@/lib/npc-groups";
import {
  DARKGRAM_BUCKET,
  ACTIVE_PROFILE_COOKIE,
  type DarkgramComment,
  type DarkgramNotification,
  type DarkgramPost,
  type DarkgramProfile,
  type DarkgramStats,
  type DarkgramStoryGroup,
} from "@/lib/darkgram-types";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** URLs assinadas valem 1 h: o feed pode ficar aberto sem imagens quebrarem. */
const SIGNED_TTL = 60 * 60;

type ProfileRow = {
  id: string;
  handle: string;
  display_name: string;
  subtitle: string | null;
  bio: string | null;
  is_private: boolean;
  avatar_path: string | null;
  character_id: string | null;
  npc_id: string | null;
  location_id: string | null;
};

const PROFILE_COLUMNS = "id, handle, display_name, subtitle, bio, avatar_path, character_id, npc_id, location_id, is_private";

async function signPaths(supabase: Supabase, paths: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter(Boolean))];
  if (unique.length === 0) return new Map();
  const avatars = unique.filter((path) => path.includes("/avatar-"));
  const data = avatars.length ? (await supabase.storage.from(DARKGRAM_BUCKET).createSignedUrls(avatars, SIGNED_TTL)).data : [];
  const map = new Map<string, string>();
  for (const path of unique) if (!avatars.includes(path)) map.set(path, "/app/darkgram/media?path=" + encodeURIComponent(path));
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

  const locationIds = rows.flatMap((r) => r.location_id && !r.avatar_path ? [r.location_id] : []);
  const [meta, npcs, locations, avatarUrls, clans] = await Promise.all([
    // memorial + clã via função (a RLS de characters não mostra a ficha de outro jogador)
    supabase.rpc("darkgram_profile_meta", { p_profile_ids: rows.map((r) => r.id) }).then((r) => r.data ?? []),
    npcIds.length
      ? supabase
          .from("npcs")
          .select("id, portrait_path")
          .in("id", npcIds)
          .then((r) => r.data ?? [])
      : Promise.resolve([]),
    locationIds.length
      ? supabase.from("locations").select("id, cover_path").in("id", locationIds).eq("status", "published").then((r) => r.data ?? [])
      : Promise.resolve([]),
    signPaths(
      supabase,
      rows.map((r) => r.avatar_path ?? ""),
    ),
    supabase
      .from("reference_clans")
      .select("id, name")
      .then((r) => r.data ?? []),
  ]);

  const clanName = new Map(clans.map((c) => [c.id, c.name]));
  clanName.set("caitiff", "Caitiff");
  clanName.set("thin_blood", "Sangue-Ralo");
  const metaById = new Map(meta.map((m) => [m.profile_id, m]));
  const covers = new Map(locations.map((l) => [l.id, l.cover_path]));
  const npcById = new Map(npcs.map((n) => [n.id, n]));

  return rows.map((r) => {
    const m = metaById.get(r.id);
    const npc = r.npc_id ? npcById.get(r.npc_id) : undefined;
    // Sem avatar próprio, usa a imagem pública do Códice.
    const fallback = r.location_id
      ? locationImageUrl(covers.get(r.location_id))
      : npcImageUrl(npc?.portrait_path ?? null);
    return {
      id: r.id,
      handle: r.handle,
      displayName: r.display_name,
      bio: r.bio,
      avatarUrl: (r.avatar_path && avatarUrls.get(r.avatar_path)) || fallback,
      isPrivate: r.is_private,
      avatarPath: r.avatar_path,
      kind: r.location_id ? "location" : r.npc_id ? "npc" : r.character_id ? "character" : "other",
      // NPC no Darkgram é um perfil comum: nada do verbete do Códice (cargo etc.).
      customSubtitle: r.subtitle,
      subtitle: r.subtitle ?? (r.character_id && m?.clan_id ? (clanName.get(m.clan_id) ?? null) : null),
      memorial: m?.memorial ?? false,
      characterId: r.character_id,
      npcId: r.npc_id,
      locationId: r.location_id,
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
  const [supabase, user] = await Promise.all([createClient(), getRequestUser()]);
  const auth = { user };
  if (!auth.user) return null;

  // Vínculo (com o id da crônica, via join pelo slug) e personagens do
  // usuário em paralelo — antes eram três consultas em fila.
  const [{ data: membership }, { data: myCharacterRows }] = await Promise.all([
    supabase
      .from("chronicle_memberships")
      .select("role, chronicle_id, chronicles!inner(slug)")
      .eq("chronicles.slug", DEFAULT_CHRONICLE_SLUG)
      .eq("user_id", auth.user.id)
      .maybeSingle(),
    supabase
      .from("characters")
      .select("id, name, status, chronicle_id, chronicles!inner(slug)")
      .eq("chronicles.slug", DEFAULT_CHRONICLE_SLUG)
      .eq("owner_id", auth.user.id)
      .in("status", ["approved", "published"]),
  ]);
  if (!membership) return null;
  const chronicle = { id: membership.chronicle_id };
  const isStaff = membership.role === "storyteller" || membership.role === "admin";
  const myCharacters = (myCharacterRows ?? []).map(({ id, name, status }) => ({ id, name, status }));
  const activeCharacterIds = (myCharacters ?? []).map((c) => c.id);

  const [characterProfiles, staffProfiles] = await Promise.all([
    activeCharacterIds.length
      ? supabase
          .from("social_profiles")
          .select(PROFILE_COLUMNS)
          .in("character_id", activeCharacterIds)
          .then((r) => r.data ?? [])
      : Promise.resolve([] as ProfileRow[]),
    isStaff
      ? supabase
          .from("social_profiles")
          .select(PROFILE_COLUMNS)
          .eq("chronicle_id", chronicle.id)
          .is("character_id", null)
          .order("display_name")
          .then((r) => r.data ?? [])
      : Promise.resolve([] as ProfileRow[]),
  ]);

  const actable = await hydrateProfiles(supabase, [...characterProfiles, ...staffProfiles]);
  const withProfile = new Set(characterProfiles.map((p) => p.character_id));
  const pendingCharacters = (myCharacters ?? []).filter((c) => !withProfile.has(c.id)).map((c) => ({ id: c.id, name: c.name }));

  const cookieStore = await cookies();
  const wanted = cookieStore.get(ACTIVE_PROFILE_COOKIE)?.value;
  const active = actable.find((p) => p.id === wanted) ?? actable[0] ?? null;

  return {
    supabase: active ? await createClient(active.id) : supabase,
    userId: auth.user.id,
    chronicleId: chronicle.id,
    isStaff,
    actable,
    active,
    pendingCharacters,
  };
});

// ---------------------------------------------------------------
// Posts
// ---------------------------------------------------------------

const POST_COLUMNS = "id, profile_id, caption, feed_at, extra_likes, location_id, location_name, is_pinned";

type PostRow = {
  is_pinned: boolean;
  id: string;
  profile_id: string;
  caption: string | null;
  feed_at: string;
  extra_likes: number;
  location_id: string | null;
  location_name: string | null;
};

async function hydratePosts(ctx: DarkgramContext, rows: PostRow[]): Promise<DarkgramPost[]> {
  if (rows.length === 0) return [];
  const { supabase } = ctx;
  const ids = rows.map((r) => r.id);
  const profileIds = [...new Set(rows.map((r) => r.profile_id))];

  const locationIds = [...new Set(rows.map((r) => r.location_id).filter((id): id is string => !!id))];
  const [media, likes, comments, photoTags, locationRows] = await Promise.all([
    supabase
      .from("social_post_media")
      .select("post_id, position, storage_path, width, height")
      .in("post_id", ids)
      .order("position"),
    supabase.from("social_likes").select("post_id, profile_id").in("post_id", ids),
    supabase.from("social_comments").select("post_id").in("post_id", ids),
    supabase.from("social_photo_tags").select("post_id, profile_id, created_at").in("post_id", ids).order("created_at"),
    locationIds.length
      ? supabase
          .from("locations")
          .select("id, name, slug")
          .in("id", locationIds)
          .then((r) => r.data ?? [])
      : Promise.resolve([] as { id: string; name: string; slug: string }[]),
  ]);
  const locationsById = new Map(locationRows.map((l) => [l.id, l]));
  // Autores e pessoas marcadas numa leva só.
  const profileRows = await supabase
    .from("social_profiles")
    .select(PROFILE_COLUMNS)
    .in("id", [...new Set([...profileIds, ...(photoTags.data ?? []).map((t) => t.profile_id)])]);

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
        publishedAt: r.feed_at,
        author: authors.get(r.profile_id)!,
        media: (media.data ?? [])
          .filter((m) => m.post_id === r.id)
          .map((m) => ({ url: urls.get(m.storage_path) ?? "", width: m.width, height: m.height })),
        // Real + curtidas "de cenário" que a staff dá aos posts de NPC.
        likeCount: postLikes.length + r.extra_likes,
        extraLikes: r.extra_likes,
        isPinned: r.is_pinned,
        canEdit: activeId === r.profile_id && !ctx.active?.memorial,
        likedByActive: !!activeId && postLikes.some((l) => l.profile_id === activeId),
        commentCount: (comments.data ?? []).filter((c) => c.post_id === r.id).length,
        location: postLocation(r, locationsById),
        tagged: (photoTags.data ?? [])
          .filter((t) => t.post_id === r.id && authors.has(t.profile_id))
          .map((t) => authors.get(t.profile_id)!),
        canDelete: actableIds.has(r.profile_id) || ctx.isStaff,
      } satisfies DarkgramPost;
    });
}

/** Local da foto: do Códice (com link) ou um nome livre. Local apagado/despublicado some. */
function postLocation(r: PostRow, byId: Map<string, { name: string; slug: string }>): DarkgramPost["location"] {
  if (r.location_id) {
    const l = byId.get(r.location_id);
    return l ? { name: l.name, href: `/codice/locais/${l.slug}` } : null;
  }
  return r.location_name ? { name: r.location_name, href: null } : null;
}

/** Locais publicados para o campo "Local" ao postar. */
export async function getTaggableLocations(ctx: DarkgramContext) {
  const { data } = await ctx.supabase
    .from("locations")
    .select("id, name, area, type_label, category")
    .eq("status", "published")
    .neq("name", "Outros locais")
    .order("name");
  return (data ?? []).map((l) => ({ id: l.id, name: l.name, hint: l.area && l.area !== l.name ? l.area : l.type_label, category: l.category }));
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
    .select(POST_COLUMNS)
    .eq("chronicle_id", ctx.chronicleId)
    .order("feed_at", { ascending: false }).order("id", { ascending: false })
    .limit(FEED_PAGE + 1);
  if (authorIds) query = query.in("profile_id", authorIds);
  if (before) {
    const [date, id] = before.split("|");
    if (/^[0-9T:.+Z-]+$/.test(date) && Number.isFinite(Date.parse(date))) {
      query = id && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)
        ? query.or(`feed_at.lt.${date},and(feed_at.eq.${date},id.lt.${id})`)
        : query.lt("feed_at", date);
    }
  }
  const { data } = await query;
  const rows = data ?? [];
  return {
    posts: await hydratePosts(ctx, rows.slice(0, FEED_PAGE)),
    nextCursor: rows.length > FEED_PAGE ? rows[FEED_PAGE - 1].feed_at + "|" + rows[FEED_PAGE - 1].id : null,
    following: authorIds !== null,
  };
}

/** Explorar: grade com todos os posts (só a primeira imagem). */
export async function getExplore(ctx: DarkgramContext, limit = 60) {
  const { data } = await ctx.supabase
    .from("social_posts")
    .select(POST_COLUMNS)
    .eq("chronicle_id", ctx.chronicleId)
    .order("feed_at", { ascending: false }).order("id", { ascending: false })
    .limit(limit);
  return hydratePosts(ctx, data ?? []);
}

export async function getPost(
  ctx: DarkgramContext,
  id: string,
): Promise<{ post: DarkgramPost; comments: DarkgramComment[] } | null> {
  const { data } = await ctx.supabase
    .from("social_posts")
    .select(POST_COLUMNS)
    .eq("id", id)
    .maybeSingle();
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
  const { data } = await ctx.supabase
    .from("social_profiles")
    .select(PROFILE_COLUMNS)
    .eq("handle", handle.toLowerCase())
    .maybeSingle();
  if (!data) return null;
  const [profile] = await hydrateProfiles(ctx.supabase, [data]);

  const [posts, followers, following, isFollowing, publicLink, extras] = await Promise.all([
    ctx.supabase
      .from("social_posts")
      .select(POST_COLUMNS)
      .eq("profile_id", data.id)
      .order("is_pinned", { ascending: false })
      .order("feed_at", { ascending: false }).order("id", { ascending: false }),
    ctx.supabase.from("social_follows").select("follower_id", { count: "exact", head: true }).eq("followed_id", data.id),
    ctx.supabase.from("social_follows").select("followed_id", { count: "exact", head: true }).eq("follower_id", data.id),
    ctx.active
      ? ctx.supabase
          .from("social_follows")
          .select("follower_id")
          .eq("follower_id", ctx.active.id)
          .eq("followed_id", data.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    // NPC não leva ao Códice: o perfil dele no Darkgram é só o perfil social.
    !data.character_id
      ? Promise.resolve({ data: null })
      : ctx.supabase.from("public_characters").select("slug").eq("id", data.character_id).maybeSingle(),
    ctx.supabase.from("social_profiles").select("extra_followers, extra_following, spotify_track_id").eq("id", data.id).single(),
  ]);

  const link = publicLink.data as { slug: string | null } | null;
  const codexHref = !profile.isPrivate && link?.slug ? `/codice/condenados/${link.slug}` : null;

  return {
    profile,
    postCount: (await ctx.supabase.rpc("dg_post_count", { author: data.id })).data ?? 0,
    posts: await hydratePosts(ctx, posts.data ?? []),
    spotifyTrackId: extras.data?.spotify_track_id ?? null,
    followerCount: (followers.count ?? 0) + (extras.data?.extra_followers ?? 0),
    followingCount: (following.count ?? 0) + (extras.data?.extra_following ?? 0),
    realFollowerCount: followers.count ?? 0,
    realFollowingCount: following.count ?? 0,
    isFollowing: !!isFollowing.data,
    isOwn: ctx.actable.some((p) => p.id === data.id),
    codexHref,
  };
}

/** Números do perfil para o formulário da staff: exibidos (real + extras) e reais. */
export async function getProfileCounts(ctx: DarkgramContext, profileId: string) {
  const [followers, following, extras] = await Promise.all([
    ctx.supabase.from("social_follows").select("follower_id", { count: "exact", head: true }).eq("followed_id", profileId),
    ctx.supabase.from("social_follows").select("followed_id", { count: "exact", head: true }).eq("follower_id", profileId),
    ctx.supabase.from("social_profiles").select("extra_followers, extra_following").eq("id", profileId).single(),
  ]);
  const realFollowers = followers.count ?? 0;
  const realFollowing = following.count ?? 0;
  return {
    followers: realFollowers + (extras.data?.extra_followers ?? 0),
    following: realFollowing + (extras.data?.extra_following ?? 0),
    realFollowers,
    realFollowing,
  };
}

/** Perfis que o perfil ativo segue — os únicos que ele pode marcar numa foto. */
export async function getFollowingProfiles(ctx: DarkgramContext): Promise<DarkgramProfile[]> {
  if (!ctx.active) return [];
  const { data: follows } = await ctx.supabase.from("social_follows").select("followed_id").eq("follower_id", ctx.active.id);
  const ids = (follows ?? []).map((f) => f.followed_id);
  if (ids.length === 0) return [];
  const { data } = await ctx.supabase.from("social_profiles").select(PROFILE_COLUMNS).in("id", ids).order("display_name");
  return hydrateProfiles(ctx.supabase, data ?? []);
}

export async function searchProfiles(ctx: DarkgramContext, q: string): Promise<DarkgramProfile[]> {
  const term = q
    .trim()
    .replace(/^@/, "")
    .replace(/[%_,()]/g, "");
  let query = ctx.supabase
    .from("social_profiles")
    .select(PROFILE_COLUMNS)
    .eq("chronicle_id", ctx.chronicleId)
    .order("display_name")
    .limit(40);
  if (term) query = query.or(`handle.ilike.%${term}%,display_name.ilike.%${term}%`);
  const { data } = await query;
  return hydrateProfiles(ctx.supabase, data ?? []);
}

export async function getStaffProfileOptions(ctx: DarkgramContext) {
  if (!ctx.isStaff) return { npcs: [], locations: [] };
  const [{ data: npcs }, { data: locations }] = await Promise.all([
    ctx.supabase.from("npcs").select("id, name").eq("chronicle_id", ctx.chronicleId).order("name"),
    ctx.supabase.from("locations").select("id, name").eq("chronicle_id", ctx.chronicleId)
      .eq("category", "estabelecimentos").order("name"),
  ]);
  const usedNpcs = new Set(ctx.actable.map((p) => p.npcId));
  const usedLocations = new Set(ctx.actable.map((p) => p.locationId));
  return {
    npcs: (npcs ?? []).filter((n) => !usedNpcs.has(n.id)),
    locations: (locations ?? []).filter((l) => !usedLocations.has(l.id)),
  };
}

// ---------------------------------------------------------------
// Stories (fase 2)
// ---------------------------------------------------------------

/**
 * Stories no ar, agrupados por perfil. Ordem: os do perfil ativo primeiro,
 * depois quem tem story não visto, depois o resto. `onlyProfileId`
 * restringe a um perfil (anel do avatar na página de perfil).
 */
export async function getStoryGroups(ctx: DarkgramContext, onlyProfileId?: string): Promise<DarkgramStoryGroup[]> {
  let query = ctx.supabase
    .from("social_stories")
    .select("id, profile_id, storage_path, caption, created_at, expires_at, close_only")
    .eq("chronicle_id", ctx.chronicleId)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: true })
    .limit(300);
  if (onlyProfileId) query = query.eq("profile_id", onlyProfileId);
  else {
    if (!ctx.active) return [];
    const { data } = await ctx.supabase.from("social_follows").select("followed_id").eq("follower_id", ctx.active.id);
    query = query.in("profile_id", [ctx.active.id, ...(data ?? []).map((f) => f.followed_id)]);
  }
  const { data: rows } = await query;
  if (!rows || rows.length === 0) return [];

  const profileIds = [...new Set(rows.map((r) => r.profile_id))];
  const [profileRows, views, urls] = await Promise.all([
    ctx.supabase.from("social_profiles").select(PROFILE_COLUMNS).in("id", profileIds),
    ctx.active
      ? ctx.supabase
          .from("social_story_views")
          .select("story_id")
          .eq("viewer_profile_id", ctx.active.id)
          .in(
            "story_id",
            rows.map((r) => r.id),
          )
      : Promise.resolve({ data: [] as { story_id: string }[] }),
    signPaths(
      ctx.supabase,
      rows.map((r) => r.storage_path),
    ),
  ]);
  const seen = new Set((views.data ?? []).map((v) => v.story_id));
  const profiles = new Map((await hydrateProfiles(ctx.supabase, profileRows.data ?? [])).map((p) => [p.id, p]));
  const actableIds = new Set(ctx.actable.map((p) => p.id));

  const groups = new Map<string, DarkgramStoryGroup>();
  for (const r of rows) {
    const profile = profiles.get(r.profile_id);
    if (!profile) continue;
    // "Próprio" é o perfil ATIVO. A staff opera todos os NPCs, mas, como Ren,
    // ver o story da Ivy precisa contar como visualização.
    const own = r.profile_id === ctx.active?.id;
    const canManage = actableIds.has(r.profile_id);
    const group = groups.get(r.profile_id) ?? { profile, stories: [], allSeen: true, own, canManage };
    // O que o próprio perfil postou conta como visto.
    const isSeen = own || seen.has(r.id);
    group.stories.push({
      id: r.id,
      closeOnly: r.close_only,
      url: urls.get(r.storage_path) ?? "",
      caption: r.caption,
      createdAt: r.created_at,
      expiresAt: r.expires_at,
      seen: isSeen,
    });
    if (!isSeen) group.allSeen = false;
    groups.set(r.profile_id, group);
  }

  const activeId = ctx.active?.id;
  return [...groups.values()].sort((a, b) => {
    if (a.profile.id === activeId) return -1;
    if (b.profile.id === activeId) return 1;
    if (a.allSeen !== b.allSeen) return a.allSeen ? 1 : -1;
    return (b.stories.at(-1)?.createdAt ?? "").localeCompare(a.stories.at(-1)?.createdAt ?? "");
  });
}

/** Quem viu um story (só o dono e a staff conseguem ler — RLS). */
export async function getStoryViewers(ctx: DarkgramContext, storyId: string) {
  const { data } = await ctx.supabase
    .from("social_story_views")
    .select("viewer_profile_id, viewed_at")
    .eq("story_id", storyId)
    .order("viewed_at", { ascending: false });
  if (!data || data.length === 0) return [];
  const { data: rows } = await ctx.supabase
    .from("social_profiles")
    .select(PROFILE_COLUMNS)
    .in(
      "id",
      data.map((d) => d.viewer_profile_id),
    );
  const profiles = new Map((await hydrateProfiles(ctx.supabase, rows ?? [])).map((p) => [p.id, p]));
  return data
    .filter((d) => profiles.has(d.viewer_profile_id))
    .map((d) => ({ profile: profiles.get(d.viewer_profile_id)!, viewedAt: d.viewed_at }));
}

// ---------------------------------------------------------------
// Notificações (fase 2) — sempre do perfil ativo
// ---------------------------------------------------------------

export async function getUnreadCount(ctx: DarkgramContext): Promise<number> {
  if (!ctx.active) return 0;
  const { count } = await ctx.supabase
    .from("social_notifications")
    .select("id", { count: "exact", head: true })
    .eq("recipient_profile_id", ctx.active.id)
    .is("read_at", null);
  return count ?? 0;
}

export async function getNotifications(ctx: DarkgramContext, limit = 60): Promise<DarkgramNotification[]> {
  if (!ctx.active) return [];
  const { data } = await ctx.supabase
    .from("social_notifications")
    .select("id, kind, actor_profile_id, post_id, comment_id, created_at, read_at")
    .eq("recipient_profile_id", ctx.active.id)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (!data || data.length === 0) return [];

  const postIds = [...new Set(data.map((n) => n.post_id).filter((id): id is string => !!id))];
  const commentIds = [...new Set(data.map((n) => n.comment_id).filter((id): id is string => !!id))];
  const [actorRows, media, comments] = await Promise.all([
    ctx.supabase
      .from("social_profiles")
      .select(PROFILE_COLUMNS)
      .in("id", [...new Set(data.map((n) => n.actor_profile_id))]),
    postIds.length
      ? ctx.supabase.from("social_post_media").select("post_id, storage_path").in("post_id", postIds).eq("position", 0)
      : Promise.resolve({ data: [] as { post_id: string; storage_path: string }[] }),
    commentIds.length
      ? ctx.supabase.from("social_comments").select("id, body").in("id", commentIds)
      : Promise.resolve({ data: [] as { id: string; body: string }[] }),
  ]);
  const actors = new Map((await hydrateProfiles(ctx.supabase, actorRows.data ?? [])).map((p) => [p.id, p]));
  const thumbs = await signPaths(
    ctx.supabase,
    (media.data ?? []).map((m) => m.storage_path),
  );
  const thumbByPost = new Map((media.data ?? []).map((m) => [m.post_id, thumbs.get(m.storage_path) ?? null]));
  const commentById = new Map((comments.data ?? []).map((c) => [c.id, c.body]));

  return data
    .filter((n) => actors.has(n.actor_profile_id))
    .map((n) => ({
      id: n.id,
      kind: n.kind,
      actor: actors.get(n.actor_profile_id)!,
      postId: n.post_id,
      postThumb: n.post_id ? (thumbByPost.get(n.post_id) ?? null) : null,
      commentPreview: n.comment_id ? (commentById.get(n.comment_id) ?? null) : null,
      createdAt: n.created_at,
      read: !!n.read_at,
    }));
}

// ---------------------------------------------------------------
// Denúncias (fase 2) — fila do Conselho
// ---------------------------------------------------------------

export interface DarkgramReportRow {
  id: string;
  targetKind: "post" | "comment" | "story" | "profile";
  targetId: string;
  reason: "ooc" | "inappropriate" | "harassment" | "spam" | "other";
  details: string | null;
  status: "open" | "resolved" | "dismissed";
  resolution: string | null;
  createdAt: string;
  resolvedAt: string | null;
  reporterUsername: string;
  /** O que foi denunciado, como está agora (null = já removido). */
  target: {
    label: string;
    href: string | null;
    thumb: string | null;
    text: string | null;
    author: DarkgramProfile | null;
  } | null;
}

export async function getReports(ctx: DarkgramContext, status: "open" | "closed"): Promise<DarkgramReportRow[]> {
  if (!ctx.isStaff) return [];
  ctx = { ...ctx, supabase: await createClient(ctx.active?.id, true) };
  let query = ctx.supabase
    .from("social_reports")
    .select("id, reporter_id, target_kind, target_id, reason, details, status, resolution, created_at, resolved_at")
    .eq("chronicle_id", ctx.chronicleId)
    .order("created_at", { ascending: false })
    .limit(100);
  query = status === "open" ? query.eq("status", "open") : query.neq("status", "open");
  const { data } = await query;
  if (!data || data.length === 0) return [];

  const ids = (kind: string) => data.filter((r) => r.target_kind === kind).map((r) => r.target_id);
  const [posts, comments, stories, profilesDirect, reporters] = await Promise.all([
    ids("post").length
      ? ctx.supabase.from("social_posts").select("id, profile_id, caption").in("id", ids("post"))
      : Promise.resolve({ data: [] }),
    ids("comment").length
      ? ctx.supabase.from("social_comments").select("id, profile_id, body, post_id").in("id", ids("comment"))
      : Promise.resolve({ data: [] }),
    ids("story").length
      ? ctx.supabase.from("social_stories").select("id, profile_id, storage_path, caption").in("id", ids("story"))
      : Promise.resolve({ data: [] }),
    ids("profile").length
      ? ctx.supabase.from("social_profiles").select(PROFILE_COLUMNS).in("id", ids("profile"))
      : Promise.resolve({ data: [] }),
    ctx.supabase
      .from("public_profiles")
      .select("id, username")
      .in("id", [...new Set(data.map((r) => r.reporter_id))]),
  ]);
  const postRows = (posts.data ?? []) as { id: string; profile_id: string; caption: string | null }[];
  const commentRows = (comments.data ?? []) as { id: string; profile_id: string; body: string; post_id: string }[];
  const storyRows = (stories.data ?? []) as { id: string; profile_id: string; storage_path: string; caption: string | null }[];
  const authorIds = [...postRows, ...commentRows, ...storyRows].map((r) => r.profile_id);
  const { data: authorRows } = authorIds.length
    ? await ctx.supabase
        .from("social_profiles")
        .select(PROFILE_COLUMNS)
        .in("id", [...new Set(authorIds)])
    : { data: [] as ProfileRow[] };
  const authors = new Map(
    (await hydrateProfiles(ctx.supabase, [...(authorRows ?? []), ...((profilesDirect.data ?? []) as ProfileRow[])])).map((p) => [
      p.id,
      p,
    ]),
  );

  const { data: firstMedia } = postRows.length
    ? await ctx.supabase
        .from("social_post_media")
        .select("post_id, storage_path")
        .in(
          "post_id",
          postRows.map((p) => p.id),
        )
        .eq("position", 0)
    : { data: [] as { post_id: string; storage_path: string }[] };
  const urls = await signPaths(ctx.supabase, [
    ...(firstMedia ?? []).map((m) => m.storage_path),
    ...storyRows.map((s) => s.storage_path),
  ]);
  for (const [key, url] of urls) urls.set(key, url.replace("?path=", "?review=1&path="));
  const reporterName = new Map((reporters.data ?? []).map((r) => [r.id, r.username]));

  return data.map((r) => {
    let target: DarkgramReportRow["target"] = null;
    if (r.target_kind === "post") {
      const p = postRows.find((x) => x.id === r.target_id);
      const m = (firstMedia ?? []).find((x) => x.post_id === r.target_id);
      if (p)
        target = {
          label: "Post",
          href: `/app/darkgram/p/${p.id}`,
          thumb: m ? (urls.get(m.storage_path) ?? null) : null,
          text: p.caption,
          author: authors.get(p.profile_id) ?? null,
        };
    } else if (r.target_kind === "comment") {
      const c = commentRows.find((x) => x.id === r.target_id);
      if (c)
        target = {
          label: "Comentário",
          href: `/app/darkgram/p/${c.post_id}`,
          thumb: null,
          text: c.body,
          author: authors.get(c.profile_id) ?? null,
        };
    } else if (r.target_kind === "story") {
      const st = storyRows.find((x) => x.id === r.target_id);
      if (st)
        target = {
          label: "Story",
          href: null,
          thumb: urls.get(st.storage_path) ?? null,
          text: st.caption,
          author: authors.get(st.profile_id) ?? null,
        };
    } else {
      const pr = authors.get(r.target_id);
      if (pr) target = { label: "Perfil", href: `/app/darkgram/u/${pr.handle}`, thumb: pr.avatarUrl, text: pr.bio, author: pr };
    }
    return {
      id: r.id,
      targetKind: r.target_kind,
      targetId: r.target_id,
      reason: r.reason,
      details: r.details,
      status: r.status,
      resolution: r.resolution,
      createdAt: r.created_at,
      resolvedAt: r.resolved_at,
      reporterUsername: reporterName.get(r.reporter_id) ?? "desconhecido",
      target,
    };
  });
}

// ---------------------------------------------------------------
// #tags e estatísticas (fase 3)
// ---------------------------------------------------------------

export async function getPostsByTag(ctx: DarkgramContext, tag: string) {
  const { data: tagged } = await ctx.supabase
    .from("social_post_tags")
    .select("post_id")
    .eq("chronicle_id", ctx.chronicleId)
    .eq("tag", tag.toLowerCase())
    .order("created_at", { ascending: false })
    .limit(90);
  const ids = (tagged ?? []).map((t) => t.post_id);
  if (ids.length === 0) return [];
  const { data } = await ctx.supabase
    .from("social_posts")
    .select(POST_COLUMNS)
    .in("id", ids)
    .order("feed_at", { ascending: false }).order("id", { ascending: false });
  return hydratePosts(ctx, data ?? []);
}

export async function getTrendingTags(ctx: DarkgramContext, limit = 12) {
  const { data } = await ctx.supabase.rpc("darkgram_trending_tags", { p_chronicle_id: ctx.chronicleId, p_limit: limit });
  return (data ?? []).map((t) => ({ tag: t.tag, posts: Number(t.posts) }));
}

/** Perfis para sugerir no @ (autocompletar). */
export async function suggestMentions(ctx: DarkgramContext, q: string) {
  const term = q
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, "");
  let query = ctx.supabase
    .from("social_profiles")
    .select(PROFILE_COLUMNS)
    .eq("chronicle_id", ctx.chronicleId)
    .order("handle")
    .limit(6);
  if (term) query = query.or(`handle.ilike.${term}%,display_name.ilike.%${term}%`);
  const { data } = await query;
  return hydrateProfiles(ctx.supabase, data ?? []);
}

export async function getDarkgramStats(ctx: DarkgramContext): Promise<DarkgramStats | null> {
  if (!ctx.isStaff) return null;
  const { data, error } = await ctx.supabase.rpc("darkgram_stats", { p_chronicle_id: ctx.chronicleId });
  if (error || !data) return null;
  return data as unknown as DarkgramStats;
}

export async function getNetwork(ctx: DarkgramContext) {
  const id = ctx.active!.id;
  const [incoming, outgoing, requests, friends] = await Promise.all([
    ctx.supabase.from("social_follows").select("follower_id").eq("followed_id", id),
    ctx.supabase.from("social_follows").select("followed_id").eq("follower_id", id),
    ctx.supabase.from("social_requests").select("requester").eq("recipient", id),
    ctx.supabase.from("social_close_friends").select("member_id").eq("owner_id", id),
  ]);
  const followers = incoming.data?.map((x) => x.follower_id) ?? [],
    following = outgoing.data?.map((x) => x.followed_id) ?? [],
    pending = requests.data?.map((x) => x.requester) ?? [];
  const ids = [...new Set([...followers, ...following, ...pending])];
  const { data } = ids.length
    ? await ctx.supabase.from("social_profiles").select(PROFILE_COLUMNS).in("id", ids).order("display_name")
    : { data: [] };
  const profiles = await hydrateProfiles(ctx.supabase, data ?? []);
  return {
    followers: profiles.filter((p) => followers.includes(p.id)),
    following: profiles.filter((p) => following.includes(p.id)),
    pending: profiles.filter((p) => pending.includes(p.id)),
    friends: friends.data?.map((x) => x.member_id) ?? [],
  };
}
