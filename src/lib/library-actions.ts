"use server";

import { revalidatePath } from "next/cache";
import { requireCouncilStaff } from "@/lib/council";
import { detectImageType, isPdf, MAX_LIBRARY_COVER_BYTES, MAX_LIBRARY_PDF_BYTES } from "@/lib/media";
import { LIBRARY_BUCKET } from "@/lib/library";
import { LIBRARY_CATEGORIES, type LibraryCategorySlug } from "@/lib/library-categories";

export interface LibraryActionState {
  error?: string;
  success?: boolean;
}

function slugify(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function isKnownCategory(value: string): value is LibraryCategorySlug {
  return value in LIBRARY_CATEGORIES;
}

/**
 * Upload de novo volume do Acervo — staff-only (requireCouncilStaff).
 * Single-table insert (sem RPC, ADR 0007 é só pra operações
 * multi-tabela): o upload pro Storage acontece antes, e qualquer falha
 * depois do upload remove os arquivos órfãos, mesmo padrão de
 * media-actions.ts.
 */
export async function createLibraryDocumentAction(
  _prevState: LibraryActionState,
  formData: FormData,
): Promise<LibraryActionState> {
  const title = String(formData.get("title") ?? "").trim();
  const subtitle = String(formData.get("subtitle") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const pageCountRaw = String(formData.get("pageCount") ?? "").trim();
  const categories = formData.getAll("categories").map(String).filter(isKnownCategory);
  const pdfFile = formData.get("pdf");
  const coverFile = formData.get("cover");

  if (!title) return { error: "Título é obrigatório." };
  if (categories.length === 0) return { error: "Selecione pelo menos uma categoria." };
  if (!(pdfFile instanceof File) || pdfFile.size === 0) return { error: "Selecione o arquivo PDF." };
  if (pdfFile.size > MAX_LIBRARY_PDF_BYTES) return { error: "PDF muito grande (máximo 30MB)." };

  const pdfBuffer = new Uint8Array(await pdfFile.arrayBuffer());
  if (!isPdf(pdfBuffer)) return { error: "Arquivo enviado não é um PDF válido." };

  let pageCount: number | null = null;
  if (pageCountRaw) {
    const parsed = Number(pageCountRaw);
    if (!Number.isInteger(parsed) || parsed <= 0) return { error: "Número de páginas inválido." };
    pageCount = parsed;
  }

  let coverBuffer: Uint8Array | null = null;
  let coverExtension: string | null = null;
  if (coverFile instanceof File && coverFile.size > 0) {
    if (coverFile.size > MAX_LIBRARY_COVER_BYTES) return { error: "Capa muito grande (máximo 5MB)." };
    coverBuffer = new Uint8Array(await coverFile.arrayBuffer());
    const detected = detectImageType(coverBuffer);
    if (!detected) return { error: "Formato de capa não suportado. Use JPEG, PNG ou WEBP." };
    coverExtension = detected.extension;
  }

  const { supabase, user } = await requireCouncilStaff();
  const documentId = crypto.randomUUID();
  const pdfStoragePath = `${documentId}/documento.pdf`;
  const coverStoragePath = coverExtension ? `${documentId}/capa.${coverExtension}` : null;

  const { error: pdfUploadError } = await supabase.storage
    .from(LIBRARY_BUCKET)
    .upload(pdfStoragePath, pdfBuffer, { contentType: "application/pdf", upsert: false });

  if (pdfUploadError) return { error: "Falha ao enviar o PDF. Tente novamente." };

  if (coverBuffer && coverStoragePath) {
    const { error: coverUploadError } = await supabase.storage
      .from(LIBRARY_BUCKET)
      .upload(coverStoragePath, coverBuffer, {
        contentType: detectImageType(coverBuffer)!.mime,
        upsert: false,
      });

    if (coverUploadError) {
      await supabase.storage.from(LIBRARY_BUCKET).remove([pdfStoragePath]);
      return { error: "Falha ao enviar a capa. Tente novamente." };
    }
  }

  const baseSlug = slugify(title) || "documento";
  let slug = baseSlug;
  let attempt = 1;

  for (;;) {
    const { error: insertError } = await supabase.from("library_documents").insert({
      id: documentId,
      slug,
      title,
      subtitle: subtitle || null,
      description: description || null,
      categories,
      pdf_storage_path: pdfStoragePath,
      cover_storage_path: coverStoragePath,
      page_count: pageCount,
      created_by: user.id,
    });

    if (!insertError) break;

    // slug único (uq do schema) — tenta de novo com sufixo antes de desistir.
    if (insertError.code === "23505" && attempt < 20) {
      attempt += 1;
      slug = `${baseSlug}-${attempt}`;
      continue;
    }

    const paths = coverStoragePath ? [pdfStoragePath, coverStoragePath] : [pdfStoragePath];
    await supabase.storage.from(LIBRARY_BUCKET).remove(paths);
    return { error: "Falha ao registrar o documento. Tente novamente." };
  }

  revalidatePath("/app/acervo");
  revalidatePath("/app/conselho/acervo");
  return { success: true };
}

export async function updateLibraryCoverAction(
  documentId: string,
  formData: FormData,
): Promise<LibraryActionState> {
  const { supabase } = await requireCouncilStaff();
  const { data: doc } = await supabase.from("library_documents")
    .select("id, slug, cover_storage_path")
    .eq("id", documentId)
    .maybeSingle();
  if (!doc) return { error: "Documento não encontrado." };

  const bucket = supabase.storage.from(LIBRARY_BUCKET);
  const previous = doc.cover_storage_path;
  let path: string | null = null;
  if (formData.get("remove") !== "true") {
    const file = formData.get("cover");
    if (!(file instanceof File) || !file.size) return { error: "Escolha uma imagem." };
    if (file.size > MAX_LIBRARY_COVER_BYTES) return { error: "A capa deve ter até 5 MB." };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = detectImageType(bytes);
    if (!type) return { error: "Use uma imagem JPEG, PNG ou WebP." };

    path = `${doc.id}/capa-${crypto.randomUUID()}.${type.extension}`;
    const { error } = await bucket.upload(path, bytes, { contentType: type.mime, upsert: false });
    if (error) return { error: "Falha ao enviar a nova capa." };
  }

  // Só substitui a versão que foi lida e preserva a capa anterior em caso de falha.
  const update = supabase.from("library_documents")
    .update({ cover_storage_path: path })
    .eq("id", doc.id);
  const guarded = previous ? update.eq("cover_storage_path", previous) : update.is("cover_storage_path", null);
  const { data, error } = await guarded.select("id").maybeSingle();
  if (error || !data) {
    if (path) await bucket.remove([path]);
    return { error: "Não foi possível atualizar a capa. Recarregue a página e tente novamente." };
  }
  if (previous) await bucket.remove([previous]);
  revalidatePath("/app/acervo");
  revalidatePath(`/app/acervo/${doc.slug}`);
  revalidatePath("/app/conselho/acervo");
  return { success: true };
}

export async function deleteLibraryDocumentAction(documentId: string): Promise<LibraryActionState> {
  const { supabase } = await requireCouncilStaff();

  const { data: doc } = await supabase
    .from("library_documents")
    .select("pdf_storage_path, cover_storage_path")
    .eq("id", documentId)
    .maybeSingle();

  if (!doc) return { error: "Documento não encontrado." };

  const paths = doc.cover_storage_path ? [doc.pdf_storage_path, doc.cover_storage_path] : [doc.pdf_storage_path];
  await supabase.storage.from(LIBRARY_BUCKET).remove(paths);

  const { error } = await supabase.from("library_documents").delete().eq("id", documentId);
  if (error) return { error: "Falha ao remover o documento." };

  revalidatePath("/app/acervo");
  revalidatePath("/app/conselho/acervo");
  return { success: true };
}
