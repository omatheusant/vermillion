import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/**
 * Client service-role (bypassa RLS). Uso restrito ao bot do Discord
 * (src/lib/discord/), onde não existe sessão de usuário Supabase — a
 * autenticidade da requisição vem da assinatura Ed25519 do Discord.
 * Nunca importar isto em Server Component/Action acessível por usuário.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY ausente.");

  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
