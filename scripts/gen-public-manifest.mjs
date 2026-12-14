#!/usr/bin/env node
/**
 * Gera src/lib/public-assets.generated.ts com os arquivos que existem nas
 * pastas de arte "opcional" de public/ (fundos, landing, seções, clãs).
 *
 * Essas pastas recebem arte aos poucos; o código já aponta para os nomes
 * previstos e mostra um placeholder enquanto o arquivo não existe. Sem
 * esta lista, cada arte ausente virava uma requisição 404 — e cada 404
 * renderiza a página "não encontrado" inteira no servidor (a landing
 * disparava 26 por visita). Roda antes de `dev` e `build`.
 */
import { existsSync, readdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const DIRS = ["backgrounds", "landing", "sections", "clans"];

const files = DIRS.flatMap((dir) => {
  const abs = join(root, "public", dir);
  if (!existsSync(abs)) return [];
  return readdirSync(abs, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith("."))
    .map((e) => `/${dir}/${e.name}`);
}).sort();

const out = join(root, "src/lib/public-assets.generated.ts");
const body = `// Gerado por scripts/gen-public-manifest.mjs — não editar à mão.
export const MANAGED_PUBLIC_DIRS = ${JSON.stringify(DIRS.map((d) => `/${d}/`))} as const;
export const PUBLIC_ASSETS: readonly string[] = ${JSON.stringify(files, null, 2)};
`;
if (!existsSync(out) || readFileSync(out, "utf8") !== body) writeFileSync(out, body);
console.log(`public-manifest: ${files.length} arquivo(s) em ${DIRS.join(", ")}`);
