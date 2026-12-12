#!/usr/bin/env node
/**
 * Importa os NPCs exportados do Discord (exports/npcs-com-imagens.json)
 * para as tabelas `npcs` + `npc_private_details` e as imagens para o
 * bucket `npcs` do Supabase Storage.
 *
 *   node scripts/import-npcs.mjs --dry-run [--out arquivo.json]
 *   node scripts/import-npcs.mjs
 *
 * - Os links de imagem do Discord expiram: cada imagem é baixada para a
 *   memória, convertida para WebP (sharp) e enviada direto ao Storage,
 *   sem passar pelo disco.
 * - Separação sugerida (decisão do usuário, 2026-12-12): ficam públicas a
 *   citação, cargo/domínio/clã, Personalidade e Influência e reputação;
 *   o resto vai para as seções "só narradores".
 * - Idempotente: NPC com o mesmo slug já cadastrado é pulado.
 * - Usa a service role (.env.local) — script administrativo, roda só na
 *   máquina de quem tem acesso ao projeto.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const outIndex = args.indexOf("--out");
const OUT = outIndex >= 0 ? args[outIndex + 1] : null;
const SOURCE = new URL("../exports/npcs-com-imagens.json", import.meta.url);
const BUCKET = "npcs";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z0-9_]+=/.test(l))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);
const url = env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY;
if (!url || !serviceKey) {
  console.error("SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY ausentes em .env.local.");
  process.exit(1);
}
const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

// ---------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------

const GROUP_BY_FORUM = [
  [/independentes/i, "independentes"],
  [/corte/i, "corte"],
  [/mortais/i, "mortais"],
  [/dominios|domínios/i, "dominios"],
  [/representantes/i, "representantes"],
  [/camarilla/i, "camarilla"],
];

const PUBLIC_SECTIONS = new Set(["personalidade", "influencia e reputacao"]);

/** Ajustes manuais onde o texto público vazaria um segredo de trama. */
/** Seções que o padrão deixaria públicas, mas citam segredo de trama. */
const FORCE_PRIVATE = {
  // "influência clandestina dentro do Sabá"
  "dr-lucian-morcant": ["influencia e reputacao"],
};

const ROLE_OVERRIDES = {
  // Cargo original cita a célula secreta do Sabá (vai para a seção privada).
  "dr-lucian-morcant": "Representante dos Tzimisce",
};

const SMALL_WORDS = new Set(["de", "da", "do", "das", "dos", "e", "com", "a", "o", "as", "os", "em", "na", "no", "ao", "à"]);

const fold = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

function slugify(s) {
  return fold(s)
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function titleCase(s) {
  if (s !== s.toUpperCase()) return s;
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => (i > 0 && SMALL_WORDS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ")
    .replace(/'S\b/g, "'s");
}

const stripDecor = (s) =>
  s
    .replace(/[⚜♛♱⚔️️]/g, "")
    .replace(/\s+/g, " ")
    .trim();

function cleanText(text) {
  return text
    .replace(/<@[!&]?\d+>/g, "")
    .replace(/<#\d+>/g, "")
    .split(/\r?\n/)
    .map((l) => l.replace(/[ \t]+$/g, ""))
    .filter((l) => !/^[\sㅤ༺༻━♱─—=_*-]*$/.test(l) || l.trim() === "")
    .join("\n");
}

const HEADING = /^\s*(\*\*)?\s*#{1,6}\s*(\*\*)?|^\s*\*\*\s*#/;

function headingTitle(line) {
  const raw = line.replace(/[*#_]/g, "").trim().replace(/^[IVXL]+\.\s*/, "");
  return titleCase(raw.replace(/\s+/g, " "));
}

function unquote(s) {
  return s
    .replace(/^>\s?/, "")
    .replace(/^[*_]+|[*_]+$/g, "")
    .trim()
    .replace(/^["“]|["”]$/g, "")
    .trim();
}

function tidyBody(lines) {
  return lines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function parseThread(thread, group, clans) {
  const titleParts = thread.title.split(/\s+[―—-]\s+/);
  const titleName = stripDecor(titleParts[0]);
  const titleSuffix = titleParts[1] ? stripDecor(titleParts[1]) : null;

  let lines = cleanText(thread.full_text).split("\n");

  // Legendas das imagens no fim do tópico ("Bertolt Bane ― Xerife ⚔").
  const firstName = fold(titleName.split(" ")[0]).replace(/[^a-z]/g, "");
  while (lines.length) {
    const last = lines[lines.length - 1].trim();
    if (last === "") {
      lines.pop();
      continue;
    }
    const norm = fold(last).replace(/[^a-z]/g, "");
    if (last.length < 80 && !/[.!?:]$/.test(last) && norm.startsWith(firstName)) {
      lines.pop();
      continue;
    }
    // "Sylas Bane" / legendas curtas sem pontuação logo depois da citação.
    if (last.length < 40 && !/[.!?:"”]$/.test(last) && !last.startsWith("-") && !HEADING.test(last)) {
      lines.pop();
      continue;
    }
    break;
  }

  // Citação de abertura.
  const quoteLines = [];
  let i = 0;
  while (i < lines.length && lines[i].trim() === "") i++;
  while (i < lines.length && lines[i].trim().startsWith(">")) {
    quoteLines.push(unquote(lines[i].trim()));
    i++;
  }
  const quote = quoteLines.join(" ").trim() || null;
  lines = lines.slice(i);

  // Seções.
  const sections = [];
  let current = null;
  const preamble = [];
  for (const line of lines) {
    if (HEADING.test(line) && line.replace(/[*#_\s]/g, "").length > 0) {
      current = { title: headingTitle(line), lines: [] };
      sections.push(current);
    } else if (current) {
      current.lines.push(line);
    } else {
      preamble.push(line);
    }
  }

  // Campos rotulados ("**Cargo:** ...") em qualquer parte do texto.
  const fields = {};
  // "**Cargo:** valor" ou "Cargo: valor" (alguns tópicos não usam negrito).
  const LABEL = /^(?:\*\*)?([A-Za-zÀ-ÿ][^*:]{1,39}?)(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*)$/;
  for (let li = 0; li < lines.length; li++) {
    const m = lines[li].trim().match(LABEL);
    if (!m) continue;
    const label = fold(m[1].trim());
    // O valor pode continuar nas linhas seguintes (quebra do Discord).
    let raw = m[2];
    for (let next = li + 1; next < lines.length; next++) {
      const t = lines[next].trim();
      if (!t || LABEL.test(t) || HEADING.test(t) || t.startsWith("-") || t.startsWith(">")) break;
      raw += " " + t;
    }
    const value = raw.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
    if (!value) continue;
    if ((label === "nome completo" || label === "nome") && !fields.fullName) fields.fullName = value;
    else if (label === "cargo" && !fields.role) fields.role = value;
    else if (label === "ocupacao" && !fields.occupation) fields.occupation = value;
    else if (label === "dominio" && !fields.domain) fields.domain = value;
    else if (label === "cla" && !fields.clan) fields.clan = value;
  }

  const findClan = (text) => {
    if (!text) return null;
    const t = fold(text);
    return clans.find((c) => t === fold(c.name) || t.startsWith(fold(c.name)) || fold(c.name).startsWith(t))?.id ?? null;
  };
  const clanId = findClan(fields.clan) ?? findClan(titleSuffix);

  const name = (fields.fullName ?? titleName).replace(/\.$/, "");
  const slug = slugify(name);

  let role = fields.role ?? fields.occupation ?? null;
  if (!role && titleSuffix && !findClan(titleSuffix)) role = titleSuffix;
  if (role) role = role.replace(/\.$/, "");
  if (ROLE_OVERRIDES[slug]) role = ROLE_OVERRIDES[slug];

  const publicSections = [];
  const privateSections = [];
  if (tidyBody(preamble)) privateSections.push({ title: "Notas do tópico", body: tidyBody(preamble) });
  for (const s of sections) {
    const body = tidyBody(s.lines);
    if (!body) continue;
    const entry = { title: s.title, body };
    const key = fold(s.title);
    const isPublic = PUBLIC_SECTIONS.has(key) && !(FORCE_PRIVATE[slug] ?? []).includes(key);
    (isPublic ? publicSections : privateSections).push(entry);
  }

  return {
    slug,
    name,
    role,
    npc_group: group,
    clan_id: clanId,
    domain: fields.domain ? fields.domain.replace(/\.$/, "") : null,
    quote,
    public_sections: publicSections,
    private_sections: privateSections,
    source_url: thread.url,
    images: thread.images.map((img) => img.url),
  };
}

// ---------------------------------------------------------------
// Execução
// ---------------------------------------------------------------

async function toWebp(imageUrl) {
  const res = await fetch(imageUrl);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const input = Buffer.from(await res.arrayBuffer());
  return sharp(input).rotate().resize({ width: 1200, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
}

const data = JSON.parse(readFileSync(SOURCE, "utf8"));

const { data: chronicle, error: chronicleError } = await supabase
  .from("chronicles")
  .select("id")
  .eq("slug", "vermillion")
  .single();
if (chronicleError || !chronicle) {
  console.error("Crônica 'vermillion' não encontrada.");
  process.exit(1);
}
const { data: clans } = await supabase.from("reference_clans").select("id, name");

const parsed = [];
let order = 0;
for (const forum of data.forums) {
  const group = GROUP_BY_FORUM.find(([re]) => re.test(fold(forum.name)))?.[1] ?? "outros";
  for (const thread of forum.threads) {
    parsed.push({ ...parseThread(thread, group, clans ?? []), sort_order: order++ });
  }
}

if (DRY_RUN) {
  const { data: ex } = await supabase.from("npcs").select("slug");
  const { data: src } = await supabase.from("npc_private_details").select("source_url");
  const exSlugs = new Set((ex ?? []).map((r) => r.slug));
  const exSrc = new Set((src ?? []).map((r) => r.source_url));
  const fresh = parsed.filter((n) => !exSlugs.has(n.slug) && !exSrc.has(n.source_url));
  if (OUT) writeFileSync(OUT, JSON.stringify(fresh, null, 2));
  console.log(`Novos: ${fresh.length} de ${parsed.length}`);
  for (const n of fresh) {
    console.log(
      `${n.npc_group.padEnd(15)} ${n.name} | ${n.role ?? "—"} | clã ${n.clan_id ?? "—"} | domínio ${n.domain ?? "—"} | pub ${n.public_sections.length} priv ${n.private_sections.length} | img ${n.images.length}`,
    );
  }
  process.exit(0);
}

const { data: existing } = await supabase.from("npcs").select("slug");
const taken = new Set((existing ?? []).map((r) => r.slug));
// Também pelo tópico de origem: NPC renomeado no Conselho muda de slug,
// mas continua sendo o mesmo tópico do Discord — nunca recadastrar.
const { data: sources } = await supabase.from("npc_private_details").select("source_url");
const takenSources = new Set((sources ?? []).map((r) => r.source_url).filter(Boolean));

let created = 0;
let skipped = 0;
for (const npc of parsed) {
  if (taken.has(npc.slug) || takenSources.has(npc.source_url)) {
    skipped++;
    console.log(`= ${npc.name} (já cadastrado)`);
    continue;
  }
  const id = randomUUID();
  const paths = [];
  for (const [index, imageUrl] of npc.images.entries()) {
    try {
      const webp = await toWebp(imageUrl);
      const path = `${id}/${index === 0 ? "retrato" : `imagem-${index + 1}`}.webp`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, webp, { contentType: "image/webp", upsert: true });
      if (error) throw error;
      paths.push(path);
    } catch (e) {
      console.warn(`  ! imagem ${index + 1} de ${npc.name}: ${e.message}`);
    }
  }

  const { error: insertError } = await supabase.from("npcs").insert({
    id,
    chronicle_id: chronicle.id,
    slug: npc.slug,
    name: npc.name,
    role: npc.role,
    npc_group: npc.npc_group,
    clan_id: npc.clan_id,
    domain: npc.domain,
    quote: npc.quote,
    public_sections: npc.public_sections,
    portrait_path: paths[0] ?? null,
    // Vampiros têm duas artes (humana e vampírica): a 2ª entra como face
    // vampírica do hover — se vier trocada, "Inverter as duas artes" no
    // Conselho resolve. Mortais guardam a 2ª na galeria.
    vampire_portrait_path: npc.npc_group === "mortais" ? null : (paths[1] ?? null),
    gallery_paths: npc.npc_group === "mortais" ? paths.slice(1) : paths.slice(2),
    status: "published",
    sort_order: npc.sort_order,
  });
  if (insertError) {
    console.error(`x ${npc.name}: ${insertError.message}`);
    if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
    continue;
  }
  const { error: privateError } = await supabase.from("npc_private_details").insert({
    npc_id: id,
    chronicle_id: chronicle.id,
    private_sections: npc.private_sections,
    source_url: npc.source_url,
  });
  if (privateError) {
    console.error(`x ${npc.name} (parte privada): ${privateError.message} — desfazendo`);
    await supabase.from("npcs").delete().eq("id", id);
    if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
    continue;
  }
  created++;
  console.log(`+ ${npc.name} (${paths.length} imagens)`);
}

console.log(`\nCriados: ${created} · já existiam: ${skipped} · total no arquivo: ${parsed.length}`);
