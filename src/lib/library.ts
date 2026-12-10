import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { LIBRARY_CATEGORIES, type LibraryCategorySlug } from "@/lib/library-categories";

export const LIBRARY_BUCKET = "library";

export interface LibraryDocument {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  categories: LibraryCategorySlug[];
  fileUrl: string;
  downloadUrl: string;
  downloadName: string;
  coverUrl: string | null;
  pageCount: number | null;
}

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

const VIEW_URL_TTL = 3600;
const COVER_URL_TTL = 300;

function isKnownCategory(value: string): value is LibraryCategorySlug {
  return value in LIBRARY_CATEGORIES;
}

async function toDisplayDocument(
  supabase: SupabaseClient,
  row: {
    id: string;
    slug: string;
    title: string;
    subtitle: string | null;
    description: string | null;
    categories: string[];
    pdf_storage_path: string;
    cover_storage_path: string | null;
    page_count: number | null;
  },
): Promise<LibraryDocument> {
  const downloadName = row.pdf_storage_path.split("/").pop() ?? `${row.slug}.pdf`;

  const [{ data: view }, { data: download }, cover] = await Promise.all([
    supabase.storage.from(LIBRARY_BUCKET).createSignedUrl(row.pdf_storage_path, VIEW_URL_TTL),
    supabase.storage
      .from(LIBRARY_BUCKET)
      .createSignedUrl(row.pdf_storage_path, VIEW_URL_TTL, { download: downloadName }),
    row.cover_storage_path
      ? supabase.storage.from(LIBRARY_BUCKET).createSignedUrl(row.cover_storage_path, COVER_URL_TTL)
      : Promise.resolve(null),
  ]);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    description: row.description,
    categories: row.categories.filter(isKnownCategory),
    fileUrl: view?.signedUrl ?? "",
    downloadUrl: download?.signedUrl ?? view?.signedUrl ?? "",
    downloadName,
    coverUrl: cover?.data?.signedUrl ?? null,
    pageCount: row.page_count,
  };
}

/** Catálogo do Acervo — material autoral do Vermillion, nunca o corebook/players_guide originais (CLAUDE.md "Regras inegociáveis"). */
export async function listLibraryDocuments(supabase: SupabaseClient): Promise<LibraryDocument[]> {
  const { data } = await supabase
    .from("library_documents")
    .select("id, slug, title, subtitle, description, categories, pdf_storage_path, cover_storage_path, page_count")
    .order("created_at", { ascending: true });

  if (!data || data.length === 0) return [];
  return Promise.all(data.map((row) => toDisplayDocument(supabase, row)));
}

export function getLibraryDocumentsByCategory(
  documents: LibraryDocument[],
  category: LibraryCategorySlug,
): LibraryDocument[] {
  return documents.filter((doc) => doc.categories.includes(category));
}

export async function getLibraryDocument(supabase: SupabaseClient, slug: string): Promise<LibraryDocument | null> {
  const { data } = await supabase
    .from("library_documents")
    .select("id, slug, title, subtitle, description, categories, pdf_storage_path, cover_storage_path, page_count")
    .eq("slug", slug)
    .maybeSingle();

  if (!data) return null;
  return toDisplayDocument(supabase, data);
}
