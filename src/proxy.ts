import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Roda em todas as rotas exceto assets estáticos — necessário para
     * refrescar a sessão mesmo em páginas públicas (ex.: header precisa
     * saber se há usuário logado). /api/discord fica de fora: o bot não
     * tem sessão e precisa responder ao Discord em menos de 3s. /api/schedules
     * também: só o agendador da Vercel chama, sem sessão.
     */
    "/((?!api/discord|api/schedules|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
