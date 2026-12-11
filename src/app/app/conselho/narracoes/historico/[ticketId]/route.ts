import { notFound } from "next/navigation";
import { requireCouncilStaff } from "@/lib/council";
import { TRANSCRIPT_BUCKET } from "@/lib/narration";

/**
 * Entrega o histórico (.txt) de um pedido fechado. Staff-only: a sessão
 * é a do narrador logado, então RLS do bucket também barra o resto.
 * ?baixar=1 força download; sem ele, abre no navegador.
 */
export async function GET(request: Request, { params }: { params: Promise<{ ticketId: string }> }) {
  const { supabase } = await requireCouncilStaff();
  const { ticketId } = await params;

  const { data: ticket } = await supabase
    .from("narration_tickets")
    .select("discord_username, created_at, transcript_storage_path")
    .eq("id", ticketId)
    .maybeSingle();
  if (!ticket?.transcript_storage_path) notFound();

  const { data: file } = await supabase.storage.from(TRANSCRIPT_BUCKET).download(ticket.transcript_storage_path);
  if (!file) notFound();

  const date = ticket.created_at.slice(0, 10);
  const filename = `narracao-${ticket.discord_username}-${date}.txt`.replace(/[^\w.-]/g, "_");
  const download = new URL(request.url).searchParams.get("baixar") === "1";

  return new Response(await file.text(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
