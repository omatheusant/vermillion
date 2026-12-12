import { handleSchedule } from "@vercel/schedules";
import { purgeExpiredStories } from "@/lib/darkgram-maintenance";

/**
 * Limpeza de stories vencidos, chamada só pelo agendador da Vercel
 * (trigger `schedule/v1beta` em vercel.json — sem endpoint público).
 */
export const POST = handleSchedule(async (metadata) => {
  const removed = await purgeExpiredStories();
  console.log(`[darkgram] ${metadata.name} ${metadata.executionId}: ${removed} story(s) vencido(s) removido(s)`);
});
