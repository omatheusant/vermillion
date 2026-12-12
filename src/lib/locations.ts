import "server-only";
import { createClient } from "@/lib/supabase/server";
import {
  isLocationCategory,
  locationImageUrl,
  parseFacts,
  type LocationCategory,
  type LocationFact,
} from "@/lib/location-categories";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Tudo em `locations` é público (sem spoilers); a RLS só esconde rascunhos. */
const COLUMNS =
  "id, slug, name, category, area, type_label, summary, facts, quote, cover_path, gallery_paths, status, sort_order, updated_at";

export interface LocationCard {
  id: string;
  slug: string;
  name: string;
  category: LocationCategory;
  area: string | null;
  typeLabel: string | null;
  coverUrl: string | null;
  status: "draft" | "published";
  /** Apresentação de uma região (Residenciais): name = area. */
  isAreaOverview: boolean;
  summary: string | null;
  facts: LocationFact[];
  sortOrder: number;
}

export interface LocationDetail extends LocationCard {
  quote: string | null;
  coverPath: string | null;
  galleryPaths: string[];
  galleryUrls: string[];
  updatedAt: string;
}

type Row = {
  id: string;
  slug: string;
  name: string;
  category: string;
  area: string | null;
  type_label: string | null;
  summary: string | null;
  facts: unknown;
  quote: string | null;
  cover_path: string | null;
  gallery_paths: string[];
  status: string;
  sort_order: number;
  updated_at: string;
};

function toDetail(row: Row): LocationDetail {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: isLocationCategory(row.category) ? row.category : "ruas",
    area: row.area,
    typeLabel: row.type_label,
    coverUrl: locationImageUrl(row.cover_path),
    status: row.status === "published" ? "published" : "draft",
    isAreaOverview: !!row.area && row.area === row.name,
    summary: row.summary,
    facts: parseFacts(row.facts),
    sortOrder: row.sort_order,
    quote: row.quote,
    coverPath: row.cover_path,
    galleryPaths: row.gallery_paths ?? [],
    galleryUrls: (row.gallery_paths ?? []).map((p) => locationImageUrl(p)).filter((u): u is string => !!u),
    updatedAt: row.updated_at,
  };
}

// ---------------------------------------------------------------
// Público (Códice)
// ---------------------------------------------------------------

export async function getPublishedLocations(): Promise<LocationDetail[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("locations").select(COLUMNS).eq("status", "published").order("sort_order").order("name");
  return (data ?? []).map((row) => toDetail(row as Row));
}

export async function getPublishedLocationBySlug(slug: string): Promise<LocationDetail | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("locations").select(COLUMNS).eq("slug", slug).eq("status", "published").maybeSingle();
  return data ? toDetail(data as Row) : null;
}

/** Outros locais da mesma região (página do local residencial). */
export async function getPublishedLocationsInArea(area: string): Promise<LocationDetail[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("locations")
    .select(COLUMNS)
    .eq("status", "published")
    .eq("area", area)
    .order("sort_order")
    .order("name");
  return (data ?? []).map((row) => toDetail(row as Row));
}

// ---------------------------------------------------------------
// Conselho (staff — chamar só depois de requireCouncilStaff)
// ---------------------------------------------------------------

export async function getCouncilLocations(supabase: Supabase): Promise<LocationDetail[]> {
  const { data } = await supabase.from("locations").select(COLUMNS).order("sort_order").order("name");
  return (data ?? []).map((row) => toDetail(row as Row));
}

export async function getCouncilLocation(supabase: Supabase, id: string): Promise<LocationDetail | null> {
  const { data } = await supabase.from("locations").select(COLUMNS).eq("id", id).maybeSingle();
  return data ? toDetail(data as Row) : null;
}

/** Regiões já usadas (sugestões no formulário). */
export async function getLocationAreas(supabase: Supabase): Promise<string[]> {
  const { data } = await supabase.from("locations").select("area").not("area", "is", null);
  return [...new Set((data ?? []).map((r) => r.area as string))].sort((a, b) => a.localeCompare(b, "pt-BR"));
}
