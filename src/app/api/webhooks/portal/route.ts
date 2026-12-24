import { createHmac, timingSafeEqual } from "node:crypto";
import { DISCIPLINE_IDS } from "@/domain/v5/types";
import { npcImageUrl } from "@/lib/npc-groups";
import { locationImageUrl } from "@/lib/location-categories";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

const required = (limit: number) => z.string().trim().min(1).max(limit);
const actor = z.strictObject({ id: required(128), name: required(128) });
const subject = { account: z.uuid(), pc: z.uuid().optional() };
const note = {
  ...subject, actor, scope: z.enum(["character", "player"]),
  requestId: z.uuid(), body: required(20_000),
};
const optional = (limit: number) => required(limit).nullable();
const key = required(120).regex(/^[a-z0-9_-]+$/);
const common = {
  id: z.uuid(), slug: required(180).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  quote: optional(600), sort_order: z.int32(), status: z.enum(["draft", "published"]),
};
const revision = z.string().regex(/^[0-9]{1,10}$/).nullable();
const catalog = z.discriminatedUnion("kind", [
  z.strictObject({ op:z.literal("saveCatalog"), kind:z.literal("settings"), revision:revision.unwrap(),
    item:z.strictObject({
      tenets:z.string().max(4000), clans_enabled:z.array(key).max(100).nullable(),
      sects_enabled:z.array(z.enum(["camarilla","independent","sabbat","anarch"])).max(4),
      sabbat_players:z.boolean(), ancilla_creation:z.boolean(), allow_life_boon:z.boolean(),
      starting_budget:z.strictObject({merits:z.int().min(0).max(99),flaws:z.int().min(0).max(99),humanity:z.int().min(0).max(10)}),
    }) }),
  z.strictObject({ op: z.literal("saveCatalog"), revision, kind: z.literal("npcs"),
    item: z.strictObject({ ...common, name: required(120), discord: z.boolean().optional(),
      discord_description: optional(100).optional(), role: optional(200), domain: optional(200),
      summary: optional(700), clan_id: key.nullable(), npc_group: z.enum(["gerais","corte","dominios","representantes","mortais"]) }) }),
  z.strictObject({ op: z.literal("saveCatalog"), revision, kind: z.literal("locations"),
    item: z.strictObject({ ...common, name: required(160), area: optional(120), type_label: optional(160),
      category: z.enum(["ruas","estabelecimentos","vida-noturna","instituicoes","clandestinos","residenciais"]),
      summary: optional(4000), facts: z.array(z.strictObject({ label: required(60), value: required(600) })).max(20) }) }),
  z.strictObject({ op: z.literal("saveCatalog"), revision, kind: z.literal("clans"),
    item: z.strictObject({ id: key, name: required(120), epithet: optional(200), flavor_text: optional(8000),
      strengths_summary: optional(4000), bane_summary: optional(4000), compulsion_summary: optional(4000),
      disciplines: z.array(z.enum(DISCIPLINE_IDS)).length(3).refine(ids => new Set(ids).size === 3 && !ids.includes("thin_blood_alchemy")), typical_affiliations: z.array(required(120)).max(50),
      source_document: required(500), source_page: optional(120) }) }),
]);
const mediaKind = z.enum(["npcs","locations","clans","londres","condenados"]);
const media = z.strictObject({op:z.literal("media"),kind:mediaKind,id:key,revision:revision.unwrap()});
const image = media.extend({
  op:z.literal("catalogImage"), slot:z.enum(["portrait","vampire","gallery"]),
  index:z.int().nonnegative().optional(), editor:required(128),
  version:z.string().regex(/^[0-9]{1,18}$/).optional(),
  jpeg:z.string().min(4).max(640000).base64().nullable(),
}).refine(v => !(v.version && v.jpeg) && (v.index === undefined || v.slot === "gallery"));
const command = z.discriminatedUnion("op", [
  z.strictObject({ op: z.literal("catalog"), kind: mediaKind.or(z.literal("settings")) }),
  z.strictObject({
    op: z.literal("affinity"), account: z.uuid(), pc: z.uuid(), actor, target: z.uuid(),
    revision: z.uuid().nullable(), score: z.int().min(-5).max(5).nullable(), reason: required(2000),
  }),
  z.strictObject({ op: z.literal("syncCharacters") }),
  z.strictObject({ op: z.literal("characters") }),
  z.strictObject({ op: z.literal("players") }),
  z.strictObject({ op: z.literal("npcs") }),
  z.strictObject({ op: z.literal("read"), account: z.uuid().optional(), pc: z.uuid().optional(), npc: z.uuid().optional() }),
  z.strictObject({
    op: z.literal("status"), actor, account: z.uuid(), pc: z.uuid(),
    revision: z.string().regex(/^\d{1,19}$/),
    score: z.number().int().min(-5).max(5), reason: required(2000),
  }),
  z.strictObject({
    op: z.literal("note"), ...note, title: z.string().trim().max(140),
    category: z.enum(["alliance", "threat", "investigation", "general", "praise", "warning", "observation"]),
  }),
  z.strictObject({ op: z.literal("reply"), ...note, note: z.uuid() }),
  z.strictObject({
    op: z.literal("deleteNote"), ...subject, actor, scope: z.enum(["character","player"]),
    note: z.uuid(), entries: z.number().int().nonnegative(),
  }),
]);

function reject(status: number) {
  return new Response(null, { status });
}

export async function POST(request: Request) {
  const secret = process.env.PORTAL_WEBHOOK_SECRET;
  if (!secret || !/^[a-f0-9]{64}$/.test(secret)) return reject(503);
  const timestamp = request.headers.get("x-portal-timestamp") ?? "";
  const signature = request.headers.get("x-portal-signature") ?? "";
  if (!/^\d{13}$/.test(timestamp) || Math.abs(Date.now() - Number(timestamp)) > 60_000 ||
      !/^[a-f0-9]{64}$/.test(signature)) return reject(401);
  if (Number(request.headers.get("content-length")) > 680_000) return reject(413);
  const body = await request.text();
  if (body.length > 680_000) return reject(413);
  const expected = createHmac("sha256", Buffer.from(secret, "hex")).update(timestamp + "." + body).digest();
  if (!timingSafeEqual(expected, Buffer.from(signature, "hex"))) return reject(401);

  let raw: unknown;
  try {
    raw = JSON.parse(body);
  } catch {
    return reject(400);
  }
  if (raw && typeof raw === "object" && "op" in raw && (raw.op === "media" || raw.op === "catalogImage")) {
    const parsed = (raw.op === "media" ? media : image).safeParse(raw);
    if (!parsed.success) return reject(400);
    const cmd = parsed.data;
    const { kind, id, revision } = cmd;
    const category = kind === "clans" && ["caitiff","thin_blood"].includes(id) ? "clas"
      : kind === "londres" || kind === "condenados" ? kind : null;
    if (category) {
      const slot = category === "londres" ? "banner" : "portrait";
      if (cmd.op === "media") {
        const { catalog, history } = await import("@/lib/codex-images-server");
        const [entries, edits] = await Promise.all([catalog(category), history(category)]);
        if (!edits) return reject(503);
        const entry = entries.find(e => e.id === id);
        if (!entry) return reject(404);
        const versions = edits.filter(e => e.record_id === id && e.slot === slot);
        const latest = versions[0];
        const src = latest?.image ? "/api/codice/" + latest.image : entry.src;
        return Response.json({ok:true, revision:String(latest?.revision ?? 0), assets:{portrait:src},
          versions:versions.map(v => ({version:v.revision,editor:v.username,date:v.changed_at}))});
      }
      if (cmd.slot !== "portrait" || (!cmd.jpeg && !cmd.version)) return reject(400);
      const { changeImage } = await import("@/lib/archive-images");
      const form = new FormData();
      for (const [key,value] of Object.entries({category,id,slot,revision})) form.set(key,value);
      if (cmd.version) form.set("version",cmd.version);
      if (cmd.jpeg) form.set("file",new Blob([new Uint8Array(Buffer.from(cmd.jpeg,"base64"))]),"image.jpg");
      const error = await changeImage(form,cmd.editor);
      return error ? reject(error.startsWith("Outra") ? 409 : 400) : Response.json({ok:true});
    }
    if (kind !== "clans" && !z.uuid().safeParse(id).success) return reject(400);
    const db = createAdminClient();
    if (cmd.op === "media") {
      const { data,error } = await db.rpc("vm_catalog",{op:"media",p:{kind,id,revision}});
      if (error) return reject(error.code === "PT409" ? 409 : 503);
      const result = data as { assets: {portrait:string|null; vampire?:string; gallery?:string[]} };
      const a = result.assets;
      const url = kind === "locations" ? locationImageUrl : npcImageUrl;
      const portrait = kind === "clans" && a.portrait === null
        ? (await (await import("@/lib/clan-portraits")).publicPortraits()).get(id) : url(a.portrait);
      return Response.json({...result,assets:{portrait,vampire:url(a.vampire),gallery:a.gallery?.map(url)}});
    }
    const { op, jpeg, ...p } = cmd;
    if (kind === "clans" && p.slot !== "portrait" || p.slot === "vampire" && kind !== "npcs") return reject(400);
    const bucket = db.storage.from(p.kind === "locations" ? "locations" : "npcs");
    const path = jpeg ? [p.kind, p.id, crypto.randomUUID() + ".webp"].join("/") : null;
    if (jpeg && path) {
      const { default: sharp } = await import("sharp");
      const input = Buffer.from(jpeg, "base64");
      if (input.length < 2 || input.readUInt16BE(0) !== 0xffd8) return reject(400);
      const bytes = await sharp(input, { limitInputPixels: 16000000 }).rotate()
        .resize(1920,1920,{fit:"inside",withoutEnlargement:true}).webp().toBuffer().catch(() => null);
      if (!bytes) return reject(400);
      if ((await bucket.upload(path,bytes,{contentType:"image/webp"})).error) return reject(503);
    }
    const { error } = await db.rpc("vm_catalog", { op, p: {...p,path} });
    if (error) {
      if (path && error.code === "PT409") await bucket.remove([path]);
      return reject(error.code === "PT409" ? 409 : 503);
    }
    return Response.json({ok:true});
  }
  const parsed = (raw && typeof raw === "object" && "op" in raw && raw.op === "saveCatalog" ? catalog : command).safeParse(raw);
  if (!parsed.success) return reject(400);
  const { op, ...p } = parsed.data;
  if (parsed.data.op === "catalog" && (parsed.data.kind === "londres" || parsed.data.kind === "condenados")) {
    const { catalog } = await import("@/lib/codex-images-server");
    return Response.json((await catalog(parsed.data.kind)).map(({id,name}) => ({id,name,revision:"0",portraitOnly:true})));
  }
  if (parsed.data.op === "read") {
    const { npc, account, pc } = parsed.data;
    if (npc ? account || pc : !account) return reject(400);
  }
  const { data, error } = await createAdminClient().rpc(op === "catalog" || op === "saveCatalog" ? "vm_catalog" : "vm_portal", { op, p });
  if (error) {
    if (error.code === "P0002") return reject(404);
    if (["PT409", "23505"].includes(error.code)) return reject(409);
    if (["23503", "23514", "22023", "22P02"].includes(error.code)) return reject(400);
    return reject(503);
  }
  return Response.json(data, { headers: { "Cache-Control": "private, no-store" } });
}
