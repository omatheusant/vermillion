import "server-only";
import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import type { Database, Json } from "./supabase/database.types";
import { mapRpcError } from "./rpc-error";

// Apenas esta RPC, após validar a sessão, a posse e as regras nas Server Actions.
// A chave nunca é enviada ao navegador. Não expor o cliente privilegiado.
export async function commitCreation(id: string, owner: string, version: number, step: 4 | 5 | 9, input: Json) {
  const client = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.rpc("commit_character_creation", {
    p_character_id: id, p_owner: owner, p_version: version, p_step: step, p_input: input,
  });
  if (error) return { error: mapRpcError(error) };
  revalidatePath(`/app/personagens/${id}/editar/[etapa]`, "page");
  return { version: data };
}
