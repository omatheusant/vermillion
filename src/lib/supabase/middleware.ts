import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "./database.types";

const PROTECTED_PREFIXES = ["/app"];

/**
 * Refresca a sessão em toda navegação (necessário para Server
 * Components, que não conseguem escrever cookies), bloqueia rotas
 * protegidas para visitantes não autenticados e manda quem já está
 * logado direto para o Grimório ao abrir a raiz do site. Chamado por
 * src/proxy.ts.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  // getClaims refresca a sessão expirada (como getUser) e valida a
  // assinatura do JWT localmente com a chave pública (ES256, JWKS em
  // cache) — sem uma ida e volta ao Supabase Auth em toda requisição. A
  // checagem forte de sessão continua no servidor (getRequestUser).
  const { data } = await supabase.auth.getClaims();
  const signedIn = !!data?.claims?.sub;

  const isProtected = PROTECTED_PREFIXES.some((prefix) => request.nextUrl.pathname.startsWith(prefix));

  if (isProtected && !signedIn) {
    const redirectUrl = new URL("/entrar", request.url);
    redirectUrl.searchParams.set("redirecionar_para", request.nextUrl.pathname);
    return NextResponse.redirect(redirectUrl);
  }

  if (request.nextUrl.pathname === "/" && signedIn) {
    return NextResponse.redirect(new URL("/app/personagens", request.url));
  }

  return response;
}
