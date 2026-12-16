"use server";

import { revalidatePath } from "next/cache";
import { schedulePortalDelivery } from "@/lib/portal-delivery";
import { z } from "zod";
import { requireCouncilStaff } from "@/lib/council";
import { detectImageType, MAX_PORTRAIT_BYTES } from "@/lib/media";
import { isNpcGroup, MAX_NPC_SUMMARY, NPC_BUCKET } from "@/lib/npc-groups";

export interface NpcActionState {
  error?: string;
  success?: boolean;
  id?: string;
}

const npcSchema = z.object({
  npcId: z.uuid().nullable(),
  name: z.string().trim().min(1, "O nome é obrigatório.").max(120),
  role: z.string().trim().max(200),
  group: z.string().refine(isNpcGroup, "Grupo inválido."),
  clanId: z.string().trim(),
  domain: z.string().trim().max(200),
  quote: z.string().trim().max(600),
  summary: z.string().trim().max(MAX_NPC_SUMMARY, `A descrição pode ter até ${MAX_NPC_SUMMARY} caracteres.`),
  status: z.enum(["draft", "published"]),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  keptGallery: z.array(z.string()).max(12),
  /** Caminho já existente a manter em cada vaga ("" = vazia). Permite inverter as duas artes. */
  portraitKeep: z.string(),
  vampireKeep: z.string(),
});

function slugify(name: string): string {
  return (
    name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "npc"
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
 * Cria ou edita o cadastro de um NPC (só dados públicos — segredos ficam
 * no site dos narradores). As imagens sobem antes; o cadastro é gravado
 * pela função save_npc. Qualquer falha depois do upload remove os arquivos novos;
 * arquivos substituídos só saem depois que o banco confirmou.
 */
export async function saveNpcAction(_prev: NpcActionState, formData: FormData): Promise<NpcActionState> {
  const parsed = npcSchema.safeParse({
    npcId: String(formData.get("npcId") ?? "") || null,
    name: formData.get("name") ?? "",
    role: formData.get("role") ?? "",
    group: formData.get("group") ?? "gerais",
    clanId: formData.get("clanId") ?? "",
    domain: formData.get("domain") ?? "",
    quote: formData.get("quote") ?? "",
    summary: formData.get("summary") ?? "",
    status: formData.get("status") ?? "draft",
    sortOrder: formData.get("sortOrder") || 0,
    keptGallery: parseJson(formData.get("keptGallery"), []),
    portraitKeep: String(formData.get("portraitKeep") ?? ""),
    vampireKeep: String(formData.get("vampireKeep") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const input = parsed.data;

  const portrait = await readImage(formData.get("portrait"));
  if (portrait && "error" in portrait) return { error: portrait.error };
  const vampirePortrait = await readImage(formData.get("vampirePortrait"));
  if (vampirePortrait && "error" in vampirePortrait) return { error: vampirePortrait.error };
  const galleryFiles = [];
  for (const file of formData.getAll("gallery")) {
    const image = await readImage(file);
    if (image && "error" in image) return { error: image.error };
    if (image) galleryFiles.push(image);
  }

  const { supabase, chronicle } = await requireCouncilStaff();
  const id = input.npcId ?? crypto.randomUUID();

  // Estado atual (edição): de onde saem slug e imagens existentes.
  let current: {
    slug: string;
    name: string;
    portrait_path: string | null;
    vampire_portrait_path: string | null;
    gallery_paths: string[];
  } | null = null;
  if (input.npcId) {
    const { data } = await supabase
      .from("npcs")
      .select("slug, name, portrait_path, vampire_portrait_path, gallery_paths")
      .eq("id", input.npcId)
      .maybeSingle();
    if (!data) return { error: "NPC não encontrado." };
    current = data;
  }

  // Só caminhos que já pertenciam a este NPC podem ser mantidos/remanejados.
  const owned = new Set(
    [current?.portrait_path, current?.vampire_portrait_path, ...(current?.gallery_paths ?? [])].filter(
      (p): p is string => !!p,
    ),
  );
  const keptGallery = input.keptGallery.filter((p) => owned.has(p));

  const uploaded: string[] = [];
  async function upload(image: { bytes: Uint8Array; type: { extension: string; mime: string } }, base: string) {
    const path = `${id}/${base}-${Date.now().toString(36)}${uploaded.length}.${image.type.extension}`;
    const { error } = await supabase.storage
      .from(NPC_BUCKET)
      .upload(path, image.bytes, { contentType: image.type.mime, upsert: false });
    if (error) throw error;
    uploaded.push(path);
    return path;
  }

  let portraitPath = owned.has(input.portraitKeep) ? input.portraitKeep : null;
  let vampirePath = owned.has(input.vampireKeep) ? input.vampireKeep : null;
  const newGallery: string[] = [];
  try {
    if (portrait) portraitPath = await upload(portrait, "retrato");
    if (vampirePortrait) vampirePath = await upload(vampirePortrait, "vampirico");
    for (const image of galleryFiles) newGallery.push(await upload(image, "imagem"));
  } catch {
    if (uploaded.length) await supabase.storage.from(NPC_BUCKET).remove(uploaded);
    return { error: "Falha ao enviar as imagens. Tente novamente." };
  }

  const baseSlug = current && current.name === input.name ? current.slug : slugify(input.name);
  let slug = baseSlug;
  let savedId: string | null = null;
  for (let attempt = 1; attempt <= 20; attempt++) {
    const { data, error } = await supabase.rpc("save_npc", {
      p_npc_id: id,
      p_chronicle_id: chronicle.id,
      p_npc: {
        slug,
        name: input.name,
        role: input.role,
        npc_group: input.group,
        clan_id: input.clanId,
        domain: input.domain,
        quote: input.quote,
        summary: input.summary,
        portrait_path: portraitPath ?? "",
        vampire_portrait_path: vampirePath ?? "",
        gallery_paths: [...keptGallery, ...newGallery],
        status: input.status,
        sort_order: input.sortOrder,
      },
    });
    if (!error) {
      savedId = data;
      break;
    }
    if (error.code === "23505" && error.message.includes("slug")) {
      slug = `${baseSlug}-${attempt + 1}`;
      continue;
    }
    if (uploaded.length) await supabase.storage.from(NPC_BUCKET).remove(uploaded);
    return { error: error.message || "Não foi possível salvar o NPC." };
  }
  if (!savedId) {
    if (uploaded.length) await supabase.storage.from(NPC_BUCKET).remove(uploaded);
    return { error: "Já existe um NPC com esse nome." };
  }

  // Arquivos substituídos ou removidos saem só agora, com o banco salvo.
  schedulePortalDelivery();
  if (current) {
    const keep = new Set([portraitPath, vampirePath, ...keptGallery, ...newGallery]);
    const stale = [current.portrait_path, current.vampire_portrait_path, ...current.gallery_paths].filter(
      (p): p is string => !!p && !keep.has(p),
    );
    if (stale.length) await supabase.storage.from(NPC_BUCKET).remove(stale);
  }

  revalidatePath("/app/conselho/npcs");
  revalidatePath(`/app/conselho/npcs/${savedId}`);
  revalidatePath("/codice/npcs");
  if (current && current.slug !== slug) revalidatePath(`/codice/npcs/${current.slug}`);
  revalidatePath(`/codice/npcs/${slug}`);
  return { success: true, id: savedId };
}

/** Apaga o NPC e as imagens. */
export async function deleteNpcAction(npcId: string): Promise<NpcActionState> {
  const { supabase } = await requireCouncilStaff();
  const { data: npc } = await supabase.from("npcs").select("slug").eq("id", npcId).maybeSingle();
  if (!npc) return { error: "NPC não encontrado." };

  const { error } = await supabase.from("npcs").delete().eq("id", npcId);
  if (error) return { error: error.message || "Não foi possível apagar o NPC." };

  const { data: files } = await supabase.storage.from(NPC_BUCKET).list(npcId);
  if (files?.length) await supabase.storage.from(NPC_BUCKET).remove(files.map((f) => `${npcId}/${f.name}`));

  revalidatePath("/app/conselho/npcs");
  revalidatePath("/codice/npcs");
  revalidatePath(`/codice/npcs/${npc.slug}`);
  return { success: true };
}
