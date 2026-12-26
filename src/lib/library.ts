import "server-only";
import type { createClient } from "@/lib/supabase/server";

export const LIBRARY_BUCKET = "library";
type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

const VIEW_URL_TTL = 3600;
const COVER_URL_TTL = 300;

export async function listLibraryDocuments(supabase: SupabaseClient) {
  const { data } = await supabase.from("library_documents")
    .select("id, slug, title, subtitle, cover_storage_path, page_count")
    .order("created_at", { ascending: true })
    .order("id")
    .throwOnError();

  const paths = data.flatMap(row => row.cover_storage_path ? [row.cover_storage_path] : []);
  const covers = paths.length
    ? (await supabase.storage.from(LIBRARY_BUCKET).createSignedUrls(paths, COVER_URL_TTL)).data
    : [];
  const urls = new Map(covers?.map(cover => [cover.path, cover.signedUrl]));
  return data.map(({ cover_storage_path, page_count, ...book }) => ({
    ...book,
    coverUrl: cover_storage_path ? urls.get(cover_storage_path) ?? null : null,
    pageCount: page_count,
  }));
}

export type LibraryDocument = Awaited<ReturnType<typeof listLibraryDocuments>>[number];

export async function getLibraryDocument(supabase: SupabaseClient, slug: string) {
  const { data } = await supabase.from("library_documents")
    .select("title, subtitle, description, pdf_storage_path")
    .eq("slug", slug)
    .maybeSingle();
  if (!data) return null;

  const { pdf_storage_path: path, ...book } = data;
  const downloadName = path.split("/").pop() ?? `${slug}.pdf`;
  const bucket = supabase.storage.from(LIBRARY_BUCKET);
  const [{ data: view }, { data: download }] = await Promise.all([
    bucket.createSignedUrl(path, VIEW_URL_TTL),
    bucket.createSignedUrl(path, VIEW_URL_TTL, { download: downloadName }),
  ]);
  return {
    ...book,
    fileUrl: view?.signedUrl ?? "",
    downloadUrl: download?.signedUrl ?? view?.signedUrl ?? "",
    downloadName,
  };
}
