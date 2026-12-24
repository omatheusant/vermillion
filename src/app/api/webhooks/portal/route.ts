import { createHmac, timingSafeEqual } from "node:crypto";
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
      disciplines: z.array(required(120)).max(50), typical_affiliations: z.array(required(120)).max(50),
      source_document: required(500), source_page: optional(120) }) }),
]);
const image = z.strictObject({
  op: z.literal("catalogImage"), kind: z.enum(["npcs","locations","clans"]), id: key,
  slot: z.enum(["portrait","vampire","gallery"]), revision: revision.unwrap(),
  jpeg: z.string().min(4).max(640000).base64().nullable(),
});
const command = z.discriminatedUnion("op", [
  z.strictObject({ op: z.literal("catalog"), kind: z.enum(["npcs","locations","clans"]) }),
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
  if (raw && typeof raw === "object" && "op" in raw && raw.op === "catalogImage") {
    const parsed = image.safeParse(raw);
    if (!parsed.success) return reject(400);
    const { op, jpeg, ...p } = parsed.data;
    if (p.kind !== "clans" && !z.uuid().safeParse(p.id).success ||
        p.kind === "clans" && p.slot !== "portrait" || p.slot === "vampire" && p.kind !== "npcs") return reject(400);
    const db = createAdminClient();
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
