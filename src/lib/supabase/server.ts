import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";

/**
 * Client Supabase para Server Components/Actions/Route Handlers. Grava
 * cookies de sessão no servidor (@supabase/ssr) — nunca usar a
 * service-role key aqui; ela não entra no bundle nem neste client.
 */
export async function createClient(darkgramProfile?: string, review = false) {
  const cookieStore = await cookies();

  return createServerClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: {
      headers: {
        ...(darkgramProfile ? { "x-darkgram-profile": darkgramProfile } : {}),
        ...(review ? { "x-darkgram-review": "reports" } : {}),
      },
    },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Component chamando setAll durante render — ignorado
          // porque o middleware já cuida de refrescar a sessão.
        }
      },
    },
  });
}

/**
 * Usuário da requisição atual, validado uma única vez no Supabase Auth.
 * `getUser()` é uma ida e volta de rede (~200ms); antes, uma mesma página
 * chamava de 2 a 4 vezes (requireUser, GothicShell, PublicActions,
 * Darkgram). O `cache` do React deduplica dentro de um render do servidor;
 * em Server Actions e Route Handlers ele apenas executa normalmente.
 */
export const getRequestUser = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  return error ? null : data.user;
});
