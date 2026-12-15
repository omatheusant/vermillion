"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCouncilStaff } from "@/lib/council";
import { detectImageType, MAX_PORTRAIT_BYTES } from "@/lib/media";
import { isLocationCategory, LOCATION_BUCKET, MAX_LOCATION_SUMMARY } from "@/lib/location-categories";

export interface LocationActionState {
  error?: string;
  success?: boolean;
  id?: string;
}

const factSchema = z.object({
  label: z.string().trim().min(1, "Toda linha da ficha precisa de um rótulo.").max(60),
  value: z.string().trim().min(1, "Toda linha da ficha precisa de um valor.").max(600),
});

const locationSchema = z.object({
  locationId: z.uuid().nullable(),
  name: z.string().trim().min(1, "O nome é obrigatório.").max(160),
  typeLabel: z.string().trim().max(160),
  category: z.string().refine(isLocationCategory, "Sub-aba inválida."),
  area: z.string().trim().max(120),
  summary: z.string().trim().max(MAX_LOCATION_SUMMARY, `A descrição pode ter até ${MAX_LOCATION_SUMMARY} caracteres.`),
  quote: z.string().trim().max(600),
  facts: z.array(factSchema).max(20),
  status: z.enum(["draft", "published"]),
  sortOrder: z.coerce.number().int().min(0).max(99999),
  keptGallery: z.array(z.string()).max(20),
  coverKeep: z.string(),
});

function slugify(name: string): string {
  return (
    name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/&/g, " e ")
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "local"
  );
}

function parseJson<T>(value: FormDataEntryValue | null, fallback: T): T {
  try {
    return value ? (JSON.parse(String(value)) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function readImage(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_PORTRAIT_BYTES) return { error: "Imagem muito grande (máximo 8MB)." } as const;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) return { error: "Formato de imagem não suportado. Use JPEG, PNG ou WEBP." } as const;
  return { bytes, type } as const;
}

/**
 * Cria ou edita um local. As imagens sobem antes; qualquer falha depois do
 * upload remove os arquivos novos, e os substituídos só saem depois que o
 * banco confirmou. Tudo aqui é público: nada de spoilers.
 */
export async function saveLocationAction(_prev: LocationActionState, formData: FormData): Promise<LocationActionState> {
  const parsed = locationSchema.safeParse({
    locationId: String(formData.get("locationId") ?? "") || null,
    name: formData.get("name") ?? "",
    typeLabel: formData.get("typeLabel") ?? "",
    category: formData.get("category") ?? "",
    area: formData.get("area") ?? "",
    summary: formData.get("summary") ?? "",
    quote: formData.get("quote") ?? "",
    facts: parseJson(formData.get("facts"), []),
    status: formData.get("status") ?? "draft",
    sortOrder: formData.get("sortOrder") || 0,
    keptGallery: parseJson(formData.get("keptGallery"), []),
    coverKeep: String(formData.get("coverKeep") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const input = parsed.data;

  const cover = await readImage(formData.get("cover"));
  if (cover && "error" in cover) return { error: cover.error };
  const galleryFiles = [];
  for (const file of formData.getAll("gallery")) {
    const image = await readImage(file);
    if (image && "error" in image) return { error: image.error };
    if (image) galleryFiles.push(image);
  }

  const { supabase, chronicle, user } = await requireCouncilStaff();
  const id = input.locationId ?? crypto.randomUUID();

  let current: { slug: string; name: string; cover_path: string | null; gallery_paths: string[] } | null = null;
  if (input.locationId) {
    const { data } = await supabase.from("locations").select("slug, name, cover_path, gallery_paths").eq("id", input.locationId).maybeSingle();
    if (!data) return { error: "Local não encontrado." };
    current = data;
  }

  // Só caminhos que já pertenciam a este local podem ser mantidos.
  const owned = new Set([current?.cover_path, ...(current?.gallery_paths ?? [])].filter((p): p is string => !!p));
  const keptGallery = input.keptGallery.filter((p) => owned.has(p));

  const uploaded: string[] = [];
  async function upload(image: { bytes: Uint8Array; type: { extension: string; mime: string } }, base: string) {
    const path = `${id}/${base}-${Date.now().toString(36)}${uploaded.length}.${image.type.extension}`;
    const { error } = await supabase.storage.from(LOCATION_BUCKET).upload(path, image.bytes, { contentType: image.type.mime, upsert: false });
    if (error) throw error;
    uploaded.push(path);
    return path;
  }

  let coverPath = owned.has(input.coverKeep) ? input.coverKeep : null;
  const newGallery: string[] = [];
  try {
    if (cover) coverPath = await upload(cover, "capa");
    for (const image of galleryFiles) newGallery.push(await upload(image, "imagem"));
  } catch {
    if (uploaded.length) await supabase.storage.from(LOCATION_BUCKET).remove(uploaded);
    return { error: "Falha ao enviar as imagens. Tente novamente." };
  }

  const row = {
    name: input.name,
    type_label: input.typeLabel || null,
    category: input.category,
    area: input.area || null,
    summary: input.summary || null,
    quote: input.quote || null,
    facts: input.facts,
    cover_path: coverPath,
    gallery_paths: [...keptGallery, ...newGallery],
    status: input.status,
    sort_order: input.sortOrder,
  };

  const baseSlug = current && current.name === input.name ? current.slug : slugify(input.name);
  let slug = baseSlug;
  let saved = false;
  for (let attempt = 1; attempt <= 20; attempt++) {
    const { error } = current
      ? await supabase.from("locations").update({ ...row, slug }).eq("id", id)
      : await supabase.from("locations").insert({ ...row, id, slug, chronicle_id: chronicle.id, created_by: user.id });
    if (!error) {
      saved = true;
      break;
    }
    if (error.code === "23505" && error.message.includes("slug")) {
      slug = `${baseSlug}-${attempt + 1}`;
      continue;
    }
    if (uploaded.length) await supabase.storage.from(LOCATION_BUCKET).remove(uploaded);
    return { error: error.message || "Não foi possível salvar o local." };
  }
  if (!saved) {
    if (uploaded.length) await supabase.storage.from(LOCATION_BUCKET).remove(uploaded);
    return { error: "Já existe um local com esse nome." };
  }

  if (current) {
    const keep = new Set([coverPath, ...keptGallery, ...newGallery]);
    const stale = [current.cover_path, ...current.gallery_paths].filter((p): p is string => !!p && !keep.has(p));
    if (stale.length) await supabase.storage.from(LOCATION_BUCKET).remove(stale);
  }

  revalidatePath("/app/conselho/locais");
  revalidatePath(`/app/conselho/locais/${id}`);
  revalidatePath("/codice/locais");
  if (current && current.slug !== slug) revalidatePath(`/codice/locais/${current.slug}`);
  revalidatePath(`/codice/locais/${slug}`);
  return { success: true, id };
}

/** Apaga o local e as imagens. Posts do Darkgram que o usavam ficam sem local. */
export async function deleteLocationAction(locationId: string): Promise<LocationActionState> {
  const { supabase } = await requireCouncilStaff();
  const { data: location } = await supabase.from("locations").select("slug").eq("id", locationId).maybeSingle();
  if (!location) return { error: "Local não encontrado." };

  const { error } = await supabase.from("locations").delete().eq("id", locationId);
  if (error?.code === "23503") return { error: "Este local tem um perfil no Darkgram. O histórico foi preservado." };
  if (error) return { error: error.message || "Não foi possível apagar o local." };

  const { data: files } = await supabase.storage.from(LOCATION_BUCKET).list(locationId);
  if (files?.length) await supabase.storage.from(LOCATION_BUCKET).remove(files.map((f) => `${locationId}/${f.name}`));

  revalidatePath("/app/conselho/locais");
  revalidatePath("/codice/locais");
  revalidatePath(`/codice/locais/${location.slug}`);
  return { success: true };
}
