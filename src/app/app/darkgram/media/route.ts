import { createClient } from "@/lib/supabase/server";
import { getDarkgramContext } from "@/lib/darkgram";

// Confere RLS a cada leitura (inclusive Range), sem entregar um link reutilizável do Storage.
export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get("path") ?? "";
  const denied = () => new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  if (!/^[a-f0-9-]{36}\/[a-zA-Z0-9_-]+\.(webp|jpg|jpeg|png|mp4|webm)$/.test(path)) return denied();
  const ctx = await getDarkgramContext();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!ctx || !key) return denied();
  if (ctx.isStaff && new URL(request.url).searchParams.get("review") === "1")
    ctx.supabase = await createClient(ctx.active?.id, true);
  const { data } = path.includes("/story-")
    ? await ctx.supabase
        .from("social_stories")
        .select("id,close_only")
        .eq("storage_path", path)
        .gt("expires_at", new Date().toISOString())
        .limit(1)
    : await ctx.supabase.from("social_post_media").select("id").eq("storage_path", path).limit(1);
  if (!data?.length) return denied();
  const range = request.headers.get("range");
  const response = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/storage/v1/object/authenticated/social/" + path, {
    cache: "no-store",
    redirect: "error",
    headers: { apikey: key, authorization: "Bearer " + key, ...(range ? { Range: range } : {}) },
  });
  if (!response.ok) return denied();
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  });
  for (const name of ["content-type", "content-length", "content-range", "accept-ranges"]) {
    const value = response.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(response.body, { status: response.status, headers });
}
