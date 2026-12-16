import { handleSchedule } from "@vercel/schedules";
import { deliverPortalRecords } from "@/lib/portal-delivery";

export const POST = handleSchedule(async () => {
  await deliverPortalRecords();
});
