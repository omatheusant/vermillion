import { createClient } from "@/lib/supabase/server";
import { bucket } from "@/lib/codex-images";

// Storage RLS rechecks publication and access even on direct links to old versions.
export async function GET(_: Request, { params }: { params: Promise<{ owner: string; file: string }> }) {
  const { owner, file } = await params;
  if (!/^[a-f0-9-]{36}$/.test(owner) || !/^[a-f0-9-]{36}\.(webp|jpg|png)$/.test(file)) {
    return new Response(null, { status: 404 });
  }
  const db = await createClient();
  const { data } = await db.storage.from(bucket).download(owner + "/" + file);
  if (!data) return new Response(null, { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": file.endsWith(".jpg") ? "image/jpeg" : file.endsWith(".png") ? "image/png" : "image/webp",
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    }
  });
}
