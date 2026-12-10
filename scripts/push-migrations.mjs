#!/usr/bin/env node
/**
 * Aplica as migrations pendentes de supabase/migrations/ no banco remoto
 * (ADR 0010 — Supabase CLI, nunca uma ORM). Mesma leitura de
 * POSTGRES_URL_NON_POOLING de .env.local usada por gen-db-types.mjs,
 * para não depender de login interativo do Supabase CLI.
 */
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const envLocal = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const match = envLocal.match(/^POSTGRES_URL_NON_POOLING=(.*)$/m);

if (!match) {
  console.error("POSTGRES_URL_NON_POOLING não encontrada em .env.local. Rode `vercel env pull .env.local` primeiro.");
  process.exit(1);
}

const dbUrl = match[1].trim().replace(/^"|"$/g, "");

try {
  execSync(`npx -y supabase@latest db push --db-url "${dbUrl}" --yes`, {
    stdio: ["ignore", "inherit", "inherit"],
  });
} catch {
  // Nunca deixar o child_process rethrow — a mensagem de erro padrão do
  // Node inclui o comando completo (com a connection string/senha).
  console.error("Falha ao aplicar migrations (veja a saída do supabase CLI acima).");
  process.exit(1);
}
