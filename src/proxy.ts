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
     * e o webhook do portal usam credenciais de servidor.
     */
    "/((?!api/discord|api/schedules|api/webhooks/portal|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
