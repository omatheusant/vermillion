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
const command = z.discriminatedUnion("op", [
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
  if (Number(request.headers.get("content-length")) > 131_072) return reject(413);
  const body = await request.text();
  if (body.length > 131_072) return reject(413);
  const expected = createHmac("sha256", Buffer.from(secret, "hex")).update(timestamp + "." + body).digest();
  if (!timingSafeEqual(expected, Buffer.from(signature, "hex"))) return reject(401);

  let raw: unknown;
  try {
    raw = JSON.parse(body);
  } catch {
    return reject(400);
  }
  const parsed = command.safeParse(raw);
  if (!parsed.success) return reject(400);
  const { op, ...p } = parsed.data;
  if (parsed.data.op === "read") {
    const { npc, account, pc } = parsed.data;
    if (npc ? account || pc : !account) return reject(400);
  }
  const { data, error } = await createAdminClient().rpc("vm_portal", { op, p });
  if (error) {
    if (error.code === "P0002") return reject(404);
    if (["PT409", "23505"].includes(error.code)) return reject(409);
    if (["23514", "22023", "22P02"].includes(error.code)) return reject(400);
    return reject(503);
  }
  return Response.json(data, { headers: { "Cache-Control": "private, no-store" } });
}
