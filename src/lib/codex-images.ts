import type { NpcPublicProfile } from "./npcs";
import type { LocationDetail } from "./locations";

export const categories = {
  clas: "Clãs", condenados: "Os Condenados", npcs: "NPCs", locais: "Locais", londres: "Londres 2027",
};
export type Category = keyof typeof categories;
export const pictures: Record<string, string> = {
  "A Camarilla": "camarilla-ankh", "Os Anarquistas": "anarchs",
  "O Sabá": "sabbat", "A Segunda Inquisição": "second-inquisition",
};
export const londonUrl = (id: string) => "/londres/london-2027-" + id + ".webp";
export const bucket = "codex-images";
export const asset = (path: string) => "/api/codice/" + path;
export const managed = (src: string) => src.startsWith("/api/codice/");
export const key = (id: string, slot: string) => id + ":" + slot;
export type Entry = {
  id: string; name: string; slot: string; label: string; src: string | null;
  ratio: number; fit: "cover" | "contain";
};
export type Revision = {
  revision: number; record_id: string; slot: string; label: string; original: string | null;
  previous: string | null; image: string | null; username: string; changed_at: string; restored: boolean;
};
export type Published = { id: string; slot: string; image: string }[];

export function resolver(rows: Published) {
  const urls = new Map(rows.map(row => [key(row.id, row.slot), asset(row.image)]));
  return (id: string, slot: string, original: string | null) => urls.get(key(id, slot)) ?? original;
}

type Gallery = NpcPublicProfile | LocationDetail;
export function gallerySlots(record: Gallery) {
  return record.galleryPaths.filter(Boolean).map((path, i) => ({
    slot: "coverPath" in record && record.coverPath === path ? "cover" : "gallery:" + path,
    src: record.galleryUrls[i],
  }));
}

export function illustrated<T extends Gallery>(record: T, resolve: ReturnType<typeof resolver>): T {
  const galleryUrls = gallerySlots(record).map(({ slot, src }) => resolve(record.id, slot, src) ?? src);
  return "coverUrl" in record
    ? { ...record, galleryUrls, coverUrl: resolve(record.id, "cover", record.coverUrl) }
    : {
      ...record, galleryUrls, portraitUrl: resolve(record.id, "portrait", record.portraitUrl),
      vampirePortraitUrl: resolve(record.id, "vampire", record.vampirePortraitUrl)
    };
}
