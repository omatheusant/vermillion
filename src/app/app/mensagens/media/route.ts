import { createClient } from "@/lib/supabase/server";
import { inspectMedia } from "@/lib/darkgram-validation";
import sharp from "sharp";
import { z } from "zod";

const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const auth = { apikey: key!, Authorization: "Bearer " + key };
const bucket = base + "/storage/v1/object/vm-correspondence/";
const denied = () => new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });

export async function POST(request: Request) {
  const actor = new URL(request.url).searchParams.get("actor");
  const size = Number(request.headers.get("content-length"));
  if (!actor || !key || !size || size > 4194304 || request.headers.get("sec-fetch-site") === "cross-site")
    return denied();
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user || !(await db.rpc("vm_communications", { op: "upload", p: { actor } })).data) return denied();
  const file = await request.blob();
  if (file.size !== size) return denied();
  let mime = file.type;
  let content = file;
  try {
    if (["image/jpeg", "image/webp", "image/png"].includes(mime)) {
      const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 16000000, failOn: "warning" });
      if ("image/" + (await image.metadata()).format !== mime) return denied();
      mime = "image/webp";
      content = new Blob(
        [
          new Uint8Array(
            await image
              .rotate()
              .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
              .webp({ quality: 87 })
              .toBuffer(),
          ),
        ],
        { type: mime },
      );
    } else if (mime === "video/webm" || mime === "video/mp4") {
      await inspectMedia(file, mime.slice(6));
    } else if (mime === "application/pdf") {
      if ((await file.slice(0, 5).text()) !== "%PDF-" || !(await file.slice(-1024).text()).includes("%%EOF"))
        return denied();
    } else return denied();
  } catch {
    return denied();
  }
  const id = crypto.randomUUID();
  const name = (new URL(request.url).searchParams.get("name") || "Anexo")
    .replace(/[^\p{L}\p{N}._ -]/gu, "")
    .slice(0, 100);
  const uploaded = await fetch(bucket + id, {
    method: "POST",
    headers: { ...auth, "Content-Type": mime },
    body: content,
    redirect: "error",
  });
  if (!uploaded.ok) return denied();
  const stored = await fetch(base + "/rest/v1/vm_mail_files", {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ id, person: actor, account: user.id, mime, filename: name }),
  });
  if (!stored.ok) {
    await fetch(bucket + id, { method: "DELETE", headers: auth });
    return denied();
  }
  return Response.json({ id, name, mime });
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const actor = params.get("actor"),
    file = params.get("file");
  if (!key || !actor || !file || !z.uuid().safeParse(file).success) return denied();
  const db = await createClient();
  const { data } = await db.rpc("vm_communications", { op: "file", p: { actor, file } });
  const info = z.object({ mime: z.string(), name: z.string() }).safeParse(data);
  if (!info.success) return denied();
  const range = request.headers.get("range");
  const res = await fetch(bucket + file, {
    cache: "no-store",
    redirect: "error",
    headers: { ...auth, ...(range ? { Range: range } : {}) },
  });
  if (!res.ok) return denied();
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "Content-Type": info.data.mime,
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Cross-Origin-Resource-Policy": "same-origin",
  });
  if (info.data.mime === "application/pdf")
    headers.set("Content-Disposition", "attachment; filename*=UTF-8''" + encodeURIComponent(info.data.name));
  for (const h of ["content-length", "accept-ranges", "content-range"]) {
    const v = res.headers.get(h);
    if (v) headers.set(h, v);
  }
  return new Response(res.body, { status: res.status, headers });
}
