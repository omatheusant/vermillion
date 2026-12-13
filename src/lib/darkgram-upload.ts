import "server-only";
import { inspectMedia } from "./darkgram-validation";
import type { DarkgramContext } from "./darkgram";
import { videoBytes } from "./darkgram-media";

export async function verifyUpload(ctx: DarkgramContext, profile: string, path: string, purpose: "post" | "story") {
  if (
    (purpose === "story") !== path.includes("/story-") ||
    ctx.active?.id !== profile ||
    ctx.active.memorial ||
    !path.startsWith(profile + "/") ||
    !/^([\da-f-]{36})\/(story-)?[a-f0-9-]{36}\.(webp|png|mp4|webm)$/.test(path)
  )
    throw new Error("Arquivo ou perfil inválido.");
  const bucket = ctx.supabase.storage.from("social");
  const { data: info } = await bucket.info(path);
  if (!info?.id || !info.size || info.size > videoBytes) throw new Error("Confira o tamanho do arquivo e tente novamente.");
  const { data: file } = await bucket.download(path);
  if (!file) throw new Error("Não foi possível validar o arquivo.");
  const dimensions = await inspectMedia(file, path.split(".").pop()!);
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Validação indisponível.");
  // Apenas o servidor pode registrar o comprovante vinculado ao objeto verificado.
  const response = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/social_upload_checks", {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify({ path, object_id: info.id, purpose }),
  });
  if (!response.ok) throw new Error("Validação indisponível. Tente novamente.");
  return dimensions;
}
