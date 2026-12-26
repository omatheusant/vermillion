import "server-only";
import { createClient } from "@/lib/supabase/server";
import { evaluateVisibility, PUBLIC_DETAIL_FIELDS } from "@/domain/v5";
import { getCharacterPortraitSignedUrl } from "@/lib/portrait";

export interface PublicCharacterCard {
  id: string;
  slug: string | null;
  name: string;
  clanId: string | null;
  clanName: string | null;
  lineage: string;
  concept: string | null;
  apparentAge: number | null;
  ownerUsername: string | null;
  portraitUrl: string | null;
}

// A galeria só envia IDs da view public_characters. Visitantes não leem
// character_details. Cada save_character_portrait insere um novo retrato.
async function galleryPortraits(supabase: Awaited<ReturnType<typeof createClient>>, ids: string[]) {
  const { data } = await supabase
    .from("media_assets")
    .select("character_id, storage_path")
    .eq("kind", "portrait")
    .in("character_id", ids)
    .order("created_at", { ascending: false });

  const byPath = new Map<string, string>();
  const seen = new Set<string>();
  for (const { character_id, storage_path } of data ?? []) {
    if (!character_id || seen.has(character_id)) continue;
    seen.add(character_id);
    byPath.set(storage_path, character_id);
  }

  const portraits = new Map<string, string>();
  if (!byPath.size) return portraits;
  const { data: signed } = await supabase.storage.from("media").createSignedUrls([...byPath.keys()], 60);
  for (const asset of signed ?? []) {
    const id = asset.path && byPath.get(asset.path);
    if (id && asset.signedUrl && !asset.error) portraits.set(id, asset.signedUrl);
  }
  return portraits;
}

/**
 * Lista de personagens publicados — lê de public_characters (view já
 * restrita a visibility='public' AND status='published' com allowlist
 * de colunas, docs/DATA_MODEL.md §5.4) e reaplica evaluateVisibility
 * explicitamente (defesa em profundidade: mesmo que a view algum dia
 * mude, nenhum campo fora de PUBLIC_DETAIL_FIELDS chega ao caller).
 */
export async function getPublicGallery(): Promise<PublicCharacterCard[]> {
  const supabase = await createClient();

  const { data: characters } = await supabase
    .from("public_characters")
    .select("id,slug,name,owner_id,clan_id,lineage,visibility,status,concept,apparent_age")
    .order("created_at", { ascending: false });

  if (!characters || characters.length === 0) return [];

  const [{ data: clans }, { data: owners }, portraitByCharacterId] = await Promise.all([
    supabase.from("reference_clans").select("id, name"),
    supabase
      .from("public_profiles")
      .select("id, username")
      .in("id", [...new Set(characters.map((c) => c.owner_id).filter((id): id is string => !!id))]),
    galleryPortraits(supabase, characters.map((c) => c.id)),
  ]);

  const clanNameById = new Map((clans ?? []).map((c) => [c.id, c.name]));
  const usernameById = new Map((owners ?? []).map((o) => [o.id, o.username]));

  return characters.map((character) => {
    const visibility = evaluateVisibility("public", { visibility: character.visibility, status: character.status });
    const safe: Record<string, unknown> = {};
    for (const field of PUBLIC_DETAIL_FIELDS) {
      if (visibility.visibleDetailFields.includes(field)) {
        safe[field] = (character as unknown as Record<string, unknown>)[field];
      }
    }

    return {
      id: character.id,
      slug: character.slug,
      name: character.name,
      clanId: character.clan_id,
      clanName: character.clan_id ? (clanNameById.get(character.clan_id) ?? null) : null,
      lineage: character.lineage,
      concept: (safe.concept as string | null) ?? null,
      apparentAge: (safe.apparent_age as number | null) ?? null,
      ownerUsername: character.owner_id ? (usernameById.get(character.owner_id) ?? null) : null,
      portraitUrl: portraitByCharacterId.get(character.id) ?? null,
    };
  });
}

// Regenera a URL temporária apenas para o retrato público solicitado pelo editor.
export async function freshGalleryPortrait(id: string) {
  const db = await createClient();
  const { data } = await db.from("public_characters").select("id").eq("id", id).maybeSingle();
  return data?.id ? (await galleryPortraits(db, [data.id])).get(data.id) : undefined;
}

export async function getPublicProfile(username: string) {
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("public_profiles")
    .select("id, username, display_name, bio, avatar_media_id")
    .eq("username", username)
    .maybeSingle();

  if (!profile) return null;

  const { data: characters } = await supabase
    .from("public_characters")
    .select("id, slug, name, clan_id, lineage, concept, apparent_age")
    .eq("owner_id", profile.id);

  const clanIds = [...new Set((characters ?? []).map((c) => c.clan_id).filter((id): id is string => !!id))];
  const { data: clans } = clanIds.length > 0 ? await supabase.from("reference_clans").select("id, name").in("id", clanIds) : { data: [] };
  const clanNameById = new Map((clans ?? []).map((c) => [c.id, c.name]));

  return {
    profile,
    characters: (characters ?? []).map((c) => ({
      ...c,
      clanName: c.clan_id ? (clanNameById.get(c.clan_id) ?? null) : null,
    })),
  };
}

export async function getPublicCharacterBySlug(slug: string) {
  const supabase = await createClient();

  const { data: character } = await supabase.from("public_characters")
    .select("id,slug,name,owner_id,clan_id,lineage,visibility,status,social_name,apparent_age,nationality,occupation,concept,distinguishing_features,appearance,personality,public_story")
    .eq("slug", slug).maybeSingle();
  if (!character) return null;

  const visibility = evaluateVisibility("public", { visibility: character.visibility, status: character.status });
  if (!visibility.canViewCharacter) return null;

  const [{ data: clan }, { data: owner }, portraitUrl] = await Promise.all([
    character.clan_id
      ? supabase.from("reference_clans").select("name").eq("id", character.clan_id).maybeSingle()
      : Promise.resolve({ data: null }),
    character.owner_id
      ? supabase.from("public_profiles").select("username, display_name").eq("id", character.owner_id).maybeSingle()
      : Promise.resolve({ data: null }),
    getCharacterPortraitSignedUrl(supabase, character.id),
  ]);

  return { character, clan, owner, portraitUrl };
}
