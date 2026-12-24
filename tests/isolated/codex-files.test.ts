import sharp from "sharp";
import { afterEach, expect, it, vi } from "vitest";
import { readFile } from "node:fs/promises";
import { changeImage } from "@/app/app/conselho/codice/actions";
import { bucket, gallerySlots, illustrated, londonUrl, resolver } from "@/lib/codex-images";
import type { LocationDetail } from "@/lib/locations";

const files = new Map<string, Buffer>();
const rpc = vi.fn().mockResolvedValue({ error: null });
const upload = vi.fn(async (path: string, bytes: Buffer) => {
  expect(files.has(path)).toBe(false);
  files.set(path, bytes);
  return { error: null };
});
const admin = vi.fn(async () => ({
  user: { id: "admin" },
  supabase: { rpc, storage: { from: (name: string) => { expect(name).toBe(bucket); return { upload }; } } },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/night-server", () => ({ admin: () => admin() }));
vi.mock("@/lib/codex-images-server", () => ({
  history: async () => [],
  catalog: async () => [{ id: "anarchs", name: "Os Anarquistas", label: "Banner", slot: "banner", src: londonUrl("anarchs") }],
}));
afterEach(() => { files.clear(); vi.clearAllMocks(); });

function form(bytes: Uint8Array) {
  const data = new FormData();
  data.set("category", "londres");
  data.set("id", "anarchs");
  data.set("slot", "banner");
  data.set("revision", "0");
  data.set("file", new File([new Uint8Array(bytes)], "test.png", { type: "image/png" }));
  return data;
}

it.each(["png", "jpeg", "webp"] as const)("arquiva o original intacto e valida %s no servidor", async format => {
  const bytes = await sharp({ create: { width: 90, height: 120, channels: 4, background: "#73172980" } }).toFormat(format).toBuffer();
  expect(await changeImage(form(bytes))).toBeNull();
  const { p } = rpc.mock.calls[0][1];
  expect(files.get(p.original)?.equals(await readFile("public" + londonUrl("anarchs")))).toBe(true);
  const metadata = await sharp(files.get(p.image)!).metadata();
  expect(metadata).toMatchObject({ width: 90, height: 120, format: "webp", hasAlpha: format !== "jpeg" });
});

it("não publica um arquivo com extensão falsificada", async () => {
  expect(await changeImage(form(new Uint8Array([1, 2, 3])))).toBeTruthy();
  expect(upload).not.toHaveBeenCalled();
  expect(rpc).not.toHaveBeenCalled();
});
it("verifica administrador antes de enviar arquivos", async () => {
  admin.mockRejectedValueOnce(new Error("not found"));
  await expect(changeImage(form(new Uint8Array()))).rejects.toThrow("not found");
  expect(upload).not.toHaveBeenCalled();
  expect(rpc).not.toHaveBeenCalled();
});
it("mantém a galeria e a capa associadas ao arquivo após reordenação", () => {
  const record = {
    id: "x", coverPath: "cover", coverUrl: "original", galleryPaths: ["b", "cover", "a"],
    galleryUrls: ["second", "original", "first"]
  } as LocationDetail;
  expect(gallerySlots(record).map(s => s.slot)).toEqual(["gallery:b", "cover", "gallery:a"]);
  const result = illustrated(record, resolver([{ id: "x", slot: "gallery:a", image: "updated" }, { id: "x", slot: "cover", image: "new" }]));
  expect(result.galleryUrls).toEqual(["second", "/api/codice/new", "/api/codice/updated"]);
  expect(result.coverUrl).toBe("/api/codice/new");
  expect(record.coverUrl).toBe("original");
});
