import "server-only";
import { createClient, getRequestUser } from "@/lib/supabase/server";

/** Nome do perfil e URL assinada do avatar (60s) para o painel. */
export async function getDashboardProfile() {
  const [supabase, user] = await Promise.all([createClient(), getRequestUser()]);
  const userData = { user };
  if (!userData.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("avatar_media_id, display_name, username")
    .eq("id", userData.user.id)
    .maybeSingle();

  const name = profile?.display_name?.trim() || profile?.username || "Meu perfil";
  const avatarUrl = profile?.avatar_media_id ? await signAvatar(supabase, profile.avatar_media_id) : null;
  return { name, avatarUrl };
}

async function signAvatar(supabase: Awaited<ReturnType<typeof createClient>>, mediaId: string) {
  const { data: asset } = await supabase
    .from("media_assets")
    .select("storage_path")
    .eq("id", mediaId)
    .maybeSingle();

  if (!asset?.storage_path) return null;

  const { data: signed } = await supabase.storage.from("media").createSignedUrl(asset.storage_path, 60);
  return signed?.signedUrl ?? null;
}
