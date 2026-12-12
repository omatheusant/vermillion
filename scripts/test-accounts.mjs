#!/usr/bin/env node
/**
 * Contas de teste para conferir o site logado (pedido do usuário,
 * 2026-12-12): um JOGADOR e um NARRADOR, claramente rotulados, mais um
 * personagem "[TESTE]" aprovado (NÃO publicado — fora da galeria do
 * Códice) com perfil no Darkgram.
 *
 * O personagem passa pelo fluxo real (RPCs do wizard → envio → aprovação
 * pelo narrador de teste), então serve também de teste de ponta a ponta.
 *
 * Idempotente. Credenciais em scripts/.test-credentials.json (fora do git).
 *
 *   node scripts/test-accounts.mjs            cria/garante tudo e mostra as credenciais
 *   node scripts/test-accounts.mjs --clean    apaga as duas contas (e, em cascata, o que criaram)
 */
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const env = Object.fromEntries(
  readFileSync(fileURLToPath(new URL("../.env.local", import.meta.url)), "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z0-9_]+=/.test(l))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);
const URL_ = env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE = env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL_ || !ANON || !SERVICE) {
  console.error("Variáveis do Supabase ausentes em .env.local.");
  process.exit(1);
}

const admin = createClient(URL_, SERVICE, { auth: { autoRefreshToken: false, persistSession: false } });
const credentialsPath = fileURLToPath(new URL("./.test-credentials.json", import.meta.url));

const PLAYER = { email: "teste-jogador@vermillion.test", username: "teste-jogador", displayName: "Jogador (Teste)" };
const NARRATOR = { email: "teste-narrador@vermillion.test", username: "teste-narrador", displayName: "Narrador (Teste)" };
const CHARACTER_NAME = "[TESTE] Lucan Vesper";
const DARKGRAM_HANDLE = "teste.lucan";

const loadCreds = () => (existsSync(credentialsPath) ? JSON.parse(readFileSync(credentialsPath, "utf8")) : {});
const saveCreds = (c) => writeFileSync(credentialsPath, JSON.stringify(c, null, 2));

async function findUser(email) {
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`listUsers: ${error.message}`);
    const found = data.users.find((u) => u.email === email);
    if (found) return found;
    if (data.users.length < 200) return null;
  }
}

async function ensureUser(spec, creds) {
  const existing = await findUser(spec.email);
  if (existing) {
    if (!creds[spec.email]) {
      // Senha perdida: gera outra (a conta é só de teste).
      const password = `Teste-${randomUUID()}`;
      const { error } = await admin.auth.admin.updateUserById(existing.id, { password });
      if (error) throw new Error(`updateUser(${spec.email}): ${error.message}`);
      creds[spec.email] = password;
      saveCreds(creds);
    }
    return { id: existing.id, email: spec.email, password: creds[spec.email] };
  }
  const password = `Teste-${randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({
    email: spec.email,
    password,
    email_confirm: true,
    user_metadata: { username: spec.username, display_name: spec.displayName },
  });
  if (error || !data.user) throw new Error(`createUser(${spec.email}): ${error?.message}`);
  creds[spec.email] = password;
  saveCreds(creds);
  return { id: data.user.id, email: spec.email, password };
}

async function signIn(user) {
  const client = createClient(URL_, ANON, { auth: { autoRefreshToken: false, persistSession: false } });
  const { error } = await client.auth.signInWithPassword({ email: user.email, password: user.password });
  if (error) throw new Error(`signIn(${user.email}): ${error.message}`);
  return client;
}

async function rpc(client, fn, args) {
  const { data, error } = await client.rpc(fn, args);
  if (error || !data) throw new Error(`${fn}: ${error?.message}`);
  return data;
}

/** Personagem válido pelo fluxo real até "aprovado" (sem publicar). */
async function createApprovedCharacter(player, narrator, chronicleId) {
  const draft = await rpc(player, "create_character_draft", { p_chronicle_id: chronicleId, p_name: CHARACTER_NAME });
  const id = draft.id;
  let v = draft.version;
  const step = async (fn, args) => {
    v = (await rpc(player, fn, { p_character_id: id, p_expected_version: v, ...args })).version;
  };
  await step("save_character_identity", { p_name: CHARACTER_NAME, p_concept: "Personagem de TESTE para conferir o site. Pode ignorar." });
  await step("save_character_lineage", { p_lineage: "clan", p_clan_id: "toreador", p_sect: "camarilla" });
  await step("save_character_attributes", {
    p_attributes: [
      { attribute_id: "strength", value: 2 },
      { attribute_id: "dexterity", value: 3 },
      { attribute_id: "stamina", value: 2 },
      { attribute_id: "charisma", value: 4 },
      { attribute_id: "manipulation", value: 2 },
      { attribute_id: "composure", value: 3 },
      { attribute_id: "intelligence", value: 3 },
      { attribute_id: "wits", value: 2 },
      { attribute_id: "resolve", value: 1 },
    ],
  });
  await step("save_character_skills", {
    p_skill_preset: "generalist",
    p_specializations: [],
    p_skills: [
      ["persuasion", 3], ["insight", 2], ["etiquette", 2], ["academics", 2], ["investigation", 2], ["stealth", 2],
      ["subterfuge", 2], ["awareness", 2], ["athletics", 2], ["brawl", 1], ["drive", 1], ["firearms", 1],
      ["larceny", 1], ["melee", 1], ["survival", 1], ["craft", 1], ["animal_ken", 1], ["intimidation", 1], ["leadership", 1],
    ].map(([skill_id, value]) => ({ skill_id, value })),
  });
  await step("save_character_disciplines", {
    p_disciplines: [
      { discipline_id: "celerity", value: 2, source: "clan" },
      { discipline_id: "presence", value: 1, source: "clan" },
    ],
  });
  await step("save_character_advantages", { p_merits: [], p_flaws: [] });
  const conviction = randomUUID();
  await step("save_character_humanity", {
    p_convictions: [{ client_id: conviction, label: "Nunca trair quem confia em mim", position: 0 }],
    p_touchstones: [
      { conviction_client_id: conviction, name: "Um amigo mortal", bond: "amizade", meaning: "Personagem de teste.", status: "unaware", is_private: false },
    ],
  });
  await rpc(player, "save_character_story", { p_character_id: id, p_expected_version: v, p_appearance: "Personagem de TESTE." });
  await rpc(player, "submit_character_for_review", { p_character_id: id });
  await rpc(narrator, "approve_character", { p_character_id: id, p_comment: "Aprovação automática da conta de teste." });
  return id;
}

async function clean() {
  for (const spec of [PLAYER, NARRATOR]) {
    const existing = await findUser(spec.email);
    if (!existing) continue;
    // Perfis do Darkgram e posts saem em cascata com o personagem/conta.
    const { error } = await admin.auth.admin.deleteUser(existing.id);
    if (error) throw new Error(`deleteUser(${spec.email}): ${error.message}`);
    console.log(`Removida: ${spec.email}`);
  }
  if (existsSync(credentialsPath)) writeFileSync(credentialsPath, "{}");
}

async function main() {
  const creds = loadCreds();
  const { data: chronicle } = await admin.from("chronicles").select("id").eq("slug", "vermillion").single();
  if (!chronicle) throw new Error("Crônica 'vermillion' não encontrada.");

  const playerUser = await ensureUser(PLAYER, creds);
  const narratorUser = await ensureUser(NARRATOR, creds);

  // Membro da crônica com o papel certo (o jogador nunca vira staff).
  for (const [user, role] of [
    [playerUser, "player"],
    [narratorUser, "storyteller"],
  ]) {
    const { data: m } = await admin.from("chronicle_memberships").select("role").eq("user_id", user.id).eq("chronicle_id", chronicle.id).maybeSingle();
    if (!m) await admin.from("chronicle_memberships").insert({ user_id: user.id, chronicle_id: chronicle.id, role });
    else if (m.role !== role) await admin.from("chronicle_memberships").update({ role }).eq("user_id", user.id).eq("chronicle_id", chronicle.id);
  }

  const player = await signIn(playerUser);
  const narrator = await signIn(narratorUser);

  let { data: character } = await admin.from("characters").select("id, status").eq("owner_id", playerUser.id).eq("name", CHARACTER_NAME).maybeSingle();
  if (!character) {
    const id = await createApprovedCharacter(player, narrator, chronicle.id);
    character = { id, status: "approved" };
    console.log(`Personagem criado e aprovado: ${CHARACTER_NAME}`);
  } else {
    console.log(`Personagem já existe: ${CHARACTER_NAME} (${character.status})`);
  }

  const { data: profile } = await admin.from("social_profiles").select("id").eq("character_id", character.id).maybeSingle();
  if (!profile && (character.status === "approved" || character.status === "published")) {
    const { error } = await player.from("social_profiles").insert({
      chronicle_id: chronicle.id,
      character_id: character.id,
      handle: DARKGRAM_HANDLE,
      display_name: CHARACTER_NAME,
      bio: "Perfil de TESTE da equipe. Pode ignorar.",
      created_by: playerUser.id,
    });
    if (error) console.warn(`Perfil no Darkgram não criado: ${error.message}`);
    else console.log(`Perfil no Darkgram: @${DARKGRAM_HANDLE}`);
  }

  console.log("\nContas de teste prontas (credenciais em scripts/.test-credentials.json):");
  console.log(`  Jogador:  ${playerUser.email}`);
  console.log(`  Narrador: ${narratorUser.email}`);
}

(process.argv.includes("--clean") ? clean() : main()).catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
