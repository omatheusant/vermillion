"use server";

import { revalidatePath } from "next/cache";
import { requireCouncilStaff } from "@/lib/council";
import { CLAN_FOLDER, CLAN_INDEX, clanPortraitPath, portraitVersions } from "@/lib/clan-portraits";
import { NPC_BUCKET } from "@/lib/npc-groups";
import { detectImageType, MAX_PORTRAIT_BYTES } from "@/lib/media";

export async function saveClanPortrait(id: string, data: FormData) {
  const { supabase } = await requireCouncilStaff();
  const { data: clan } = await supabase.from("reference_clans").select("id").eq("id", id).maybeSingle();
  if (!clan || !/^[a-z0-9_-]+$/.test(clan.id)) return { error: "Clã não encontrado." };

  const bucket = supabase.storage.from(NPC_BUCKET);
  const path = clanPortraitPath(clan.id);
  if (data.get("remove") === "true") {
    const { error } = await bucket.remove([path]);
    if (error) return { error: "Não foi possível remover o retrato." };
  } else {
    const file = data.get("portrait");
    if (!(file instanceof File) || !file.size || file.size > MAX_PORTRAIT_BYTES) {
      return { error: "Escolha uma imagem de até 8 MB." };
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (detectImageType(bytes)?.mime !== "image/jpeg") {
      return { error: "O recorte não gerou um JPEG válido." };
    }
    const { error } = await bucket.upload(path, bytes, {
      contentType: "image/jpeg",
      upsert: true,
      cacheControl: "0",
    });
    if (error) return { error: "Não foi possível salvar o retrato. Tente novamente." };
  }

  const files = await bucket.list(CLAN_FOLDER);
  const index = files.data && await bucket.upload(
    CLAN_INDEX,
    new TextEncoder().encode(JSON.stringify(portraitVersions(files.data))),
    { contentType: "application/json", cacheControl: "0", upsert: true },
  );
  revalidatePath("/codice");
  revalidatePath("/app/conselho/clas");
  if (!index || index.error) {
    return { error: "O arquivo foi alterado, mas o índice público não foi atualizado. Tente novamente." };
  }
  return { error: null };
}
