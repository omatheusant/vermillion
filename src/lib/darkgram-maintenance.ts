import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteDarkgramDiscordMessage } from "@/lib/discord/darkgram";
import { DARKGRAM_BUCKET } from "@/lib/darkgram-types";

const BATCH = 100;
const MAX_BATCHES = 20;

/**
 * Apaga de vez os stories vencidos (24 h): mensagem no Discord, arquivo no
 * Storage e registro no banco (as visualizações saem em cascata). Roda de
 * hora em hora (Vercel Schedules) e também depois de cada story novo.
 * Idempotente: rodar duas vezes só não encontra nada na segunda.
 */
export async function purgeExpiredStories(): Promise<number> {
  const admin = createAdminClient();
  let removed = 0;
  for (let i = 0; i < MAX_BATCHES; i++) {
    const { data, error } = await admin
      .from("social_stories")
      .select("id, storage_path, discord_channel_id, discord_message_id, discord_webhook_id")
      .lt("expires_at", new Date().toISOString())
      .order("expires_at")
      .limit(BATCH);
    if (error) throw error;
    if (!data || data.length === 0) break;

    for (const s of data) {
      if (s.discord_channel_id && s.discord_message_id) {
        await deleteDarkgramDiscordMessage(s.discord_channel_id, s.discord_message_id, s.discord_webhook_id);
      }
    }
    const { error: storageError } = await admin.storage.from(DARKGRAM_BUCKET).remove(data.map((s) => s.storage_path));
    if (storageError) throw storageError;
    const { error: deleteError } = await admin
      .from("social_stories")
      .delete()
      .in(
        "id",
        data.map((s) => s.id),
      );
    if (deleteError) throw deleteError;

    removed += data.length;
    if (data.length < BATCH) break;
  }
  return removed;
}
