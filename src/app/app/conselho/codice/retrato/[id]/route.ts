import { admin } from "@/lib/night-server";
import { freshGalleryPortrait } from "@/lib/public-gallery";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await admin();
  const { id } = await params;
  const url = await freshGalleryPortrait(id);
  if (!url) return new Response(null, { status: 404 });
  return new Response(null, { status: 307, headers: { Location: url, "Cache-Control": "private, no-store" } });
}
