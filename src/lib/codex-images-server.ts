import "server-only";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";
import { getPublishedNpcs } from "./npcs";
import { getPublishedLocations } from "./locations";
import { getCodexDossiers } from "./codex";
import { publicPortraits } from "./clan-portraits";
import { getPublicGallery } from "./public-gallery";
import { gallerySlots, londonUrl, pictures, resolver, type Category, type Entry, type Published, type Revision } from "./codex-images";

export async function published(category: Category) {
  const db = await createClient();
  const { data, error } = await db.rpc("vm_codex_images", { op: "published", p: { category } });
  if (error) console.error("Códice", error.code);
  return resolver((data ?? []) as Published);
}

export async function history(category: Category) {
  const db = createAdminClient();
  const { data, error } = await db.rpc("vm_codex_images", { op: "history", p: { category } });
  return error ? null : data as Revision[];
}

export async function catalog(category: Category): Promise<Entry[]> {
  if (category === "londres") return Object.entries(pictures).map(([name, id]) => ({
    id, name, slot: "banner", label: "Banner", src: londonUrl(id), ratio: 2.45, fit: "cover",
  }));
  if (category === "clas") {
    const [{ entries }, portraits] = await Promise.all([getCodexDossiers(), publicPortraits()]);
    return entries.map(({ id, name }) => ({ id, name, slot: "portrait", label: "Símbolo", src: portraits.get(id) ?? null, ratio: .75, fit: "cover" }));
  }
  if (category === "condenados") return (await getPublicGallery()).map(({ id, name, portraitUrl }) => ({
    id, name, slot: "portrait", label: "Retrato", src: portraitUrl, ratio: .75, fit: "contain",
  }));
  const records = category === "locais" ? await getPublishedLocations() : await getPublishedNpcs();
  return records.flatMap(record => {
    const { id, name } = record;
    const entries: Entry[] = "coverUrl" in record
      ? [{ id, name, slot: "cover", label: "Capa", src: record.coverUrl, ratio: 16 / 9, fit: "cover" }]
      : [{ id, name, slot: "portrait", label: "Retrato", src: record.portraitUrl, ratio: .75, fit: "contain" },
      { id, name, slot: "vampire", label: "Face vampírica", src: record.vampirePortraitUrl, ratio: .75, fit: "contain" }];
    for (const [i, { slot, src }] of gallerySlots(record).entries()) {
      if (!entries.some(entry => entry.slot === slot)) entries.push({
        id, name, slot, label: "Galeria " + (i + 1), src, ratio: category === "locais" ? 1.5 : 1, fit: "contain",
      });
    }
    return entries;
  });
}
