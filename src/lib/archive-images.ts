import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "./supabase/admin";
import { bucket, categories, type Category } from "@/lib/codex-images";
import { catalog, history } from "@/lib/codex-images-server";

// Only catalog URLs resolved on the server are eligible for archival.
async function snapshot(src: string) {
  if (src.startsWith("/londres/")) return readFile(join(process.cwd(), "public/londres", src.slice("/londres/".length)));
  const url = new URL(src);
  if (url.origin !== new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin ||
    !url.pathname.startsWith("/storage/v1/object/")) throw Error("Origem inválida");
  const response = await fetch(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw Error("Original indisponível");
  return Buffer.from(await response.arrayBuffer());
}

export async function changeImage(form: FormData, editor: string): Promise<string | null> {
  const supabase = createAdminClient();
  const category = String(form.get("category")) as Category;
  if (!Object.hasOwn(categories, category)) return "Categoria inválida.";
  const version = form.get("version");
  const revision = Number(form.get("revision"));
  const [entries, revisions] = await Promise.all([catalog(category), history(category)]);
  const entry = entries.find(item => item.id === form.get("id") && item.slot === form.get("slot"));
  if (!entry || !revisions) return "Não foi possível consultar o registro. Atualize a página.";
  const prior = revisions.find(row => row.record_id === entry.id && row.slot === entry.slot);
  const stale = "Outra alteração foi publicada. Atualize a página antes de continuar.";
  if (revision !== (prior?.revision ?? 0)) return stale;

  async function prepare(bytes: Buffer, original: boolean) {
    const image = sharp(bytes, { limitInputPixels: 40000000, failOn: "error" });
    const { format } = await image.metadata();
    if (!["png", "jpeg", "webp"].includes(format)) throw Error("Formato inválido");
    const ext = original ? (format === "jpeg" ? "jpg" : format) : "webp";
    const path = "00000000-0000-0000-0000-000000000000" + "/" + crypto.randomUUID() + "." + ext;
    const data = original ? bytes : await image.rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 94, alphaQuality: 100 }).toBuffer();
    return { path, data, contentType: original ? "image/" + format : "image/webp" };
  }

  async function store({ path, data, contentType }: Awaited<ReturnType<typeof prepare>>) {
    const { error } = await supabase.storage.from(bucket).upload(path, data, { contentType, upsert: false });
    if (error) throw error;
    return path;
  }

  let original = null, image = null;
  if (version === null) {
    const file = form.get("file");
    if (!(file instanceof File) || !file.size || file.size > 4_000_000) return "Selecione uma imagem válida de até 4 MB após o enquadramento.";
    try {
      const prepared = await prepare(Buffer.from(await file.arrayBuffer()), false);
      if (!prior && entry.src) original = await store(await prepare(await snapshot(entry.src), true));
      image = await store(prepared);
    } catch {
      return "Não foi possível preservar o original ou enviar a imagem. A publicação não mudou.";
    }
  } else if (!prior || typeof version !== "string" || !/^\d+$/.test(version)) {
    return "Versão inválida.";
  }
  const { error } = await supabase.rpc("vm_codex_images", {
    op: version === null ? "save" : "restore",
    p: { category, id: entry.id, slot: entry.slot, label: entry.name + " · " + entry.label, revision, version, original, image, editor },
  });
  if (error) return error.message.includes("stale revision") ? stale : "Não foi possível publicar a imagem.";
  revalidatePath("/codice", "layout");
  revalidatePath("/");
  return null;
}
