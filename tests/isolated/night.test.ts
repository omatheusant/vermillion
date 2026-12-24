import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { trustLabel } from "../../src/lib/night";

const db = new PGlite();
const uid = (n: number) => "12345678-1234-4123-8123-" + String(n).padStart(12, "0");
const [realm, a, b, admin, narrator, outsider, pc, other, third, npc, secret, note] = Array.from(
  { length: 12 },
  (_, i) => uid(i + 1),
);
async function call(actor: string, task: string, p: Record<string, unknown> = {}) {
  const [name, op] = task.split(".");
  await db.query("select set_config('test.actor',$1,false)", [actor]);
  const res = await db.query<{ data: unknown }>(`select public.vm_${name}($1,$2::jsonb) as data`, [
    op,
    JSON.stringify(p),
  ]);
  return res.rows[0].data;
}
beforeAll(async () => {
  await db.exec(readFileSync("tests/isolated/schema.sql", "utf8"));
  await db.exec("create schema storage; create table storage.objects(bucket_id text); alter table npcs add gallery_paths text[], add vampire_portrait_path text, add slug text unique, add clan_id text, add quote text, add sort_order int;");
  for (const file of ["20261116120002_reference_content", "20261213000007_locations"]) {
    const sql = readFileSync("supabase/migrations/" + file + ".sql", "utf8");
    await db.exec(sql.match(/create table (?:reference_clans|locations) [^]*?\n\);/)![0]);
  }
  await db.query("insert into profiles values($1,'existing')", [uid(100)]);
  for (const f of readdirSync("supabase/migrations")
    .filter((s) => s.includes("_vm_") || s.endsWith("_portal_delivery.sql") || s.endsWith("_catalog_portal.sql") || s.endsWith("_private_identity_and_lineage_portraits.sql") || /_(character_notes|player_notes|note_categories_and_entries|player_notes_title)\.sql$/.test(s))
    .sort())
    await db.exec(readFileSync("supabase/migrations/" + f, "utf8"));
  await db.exec(readFileSync("tests/isolated/whispers-demo.sql", "utf8"));
  await db.query("insert into chronicles values($1,'vermillion')", [realm]);
  for (const user of [a, b, admin, narrator, outsider]) {
    await db.query("insert into profiles values($1,$2)", [user, user.slice(-2)]);
    await db.query("insert into chronicle_memberships values($1,$2,$3)", [
      realm,
      user,
      user === admin ? "admin" : user === narrator ? "storyteller" : "player",
    ]);
  }
  for (const [id, user] of [
    [pc, a],
    [other, b],
    [third, outsider],
  ])
    await db.query("insert into characters values($1,$2,$3,$4,'published','public')", [id, realm, user, id.slice(-2)]);
  await db.query("insert into npcs values($1,$2,'Visível','published','foto.webp'),($3,$2,'Oculto','draft',null)", [
    npc,
    realm,
    secret,
  ]);
  await db.exec("set role authenticated");
}, 30000);
afterAll(async () => {
  await db.close();
});
describe("Estreia por conta", () => {
  it("ignora contas anteriores, retoma o progresso e conclui apenas a própria introdução", async () => {
    await expect(call("", "intro.pending")).rejects.toThrow();
    expect(await call(uid(100), "intro.pending")).toBeNull();
    expect(await call(a, "intro.pending")).toEqual({ account: a, seconds: 0, trailer: null });
    const url = "https://example.org/trailer.mp4";
    for (const user of [a, narrator]) {
      await expect(call(user, "intro.publish", { url })).rejects.toThrow();
      await expect(call(user, "intro.config")).rejects.toThrow();
    }
    await expect(call(admin, "intro.publish", { url: "javascript:alert(1)" })).rejects.toThrow();
    await call(admin, "intro.publish", { url });
    expect(await call(admin, "intro.config")).toEqual({ trailer: url });
    await expect(call(b, "intro.finish", { account: a })).rejects.toThrow();
    await expect(db.query("select * from vm_private.intro")).rejects.toThrow();
    await call(a, "intro.progress", { account: a, seconds: 15 });
    expect(await call(a, "intro.pending")).toEqual({ account: a, seconds: 15, trailer: url });
    await call(a, "intro.finish", { account: a });
    await call(a, "intro.progress", { account: a, seconds: 20 });
    expect(await call(a, "intro.pending")).toBeNull();
    await call(admin, "intro.publish", { url: "" });
    expect(await call(b, "intro.pending")).toEqual({ account: b, seconds: 0, trailer: null });
    await call(b, "intro.finish", { account: b });
    await call(admin, "intro.publish", { url });
    expect(await call(b, "intro.pending")).toBeNull();
  });
});
describe("Portal da narração", () => {
  it("importa só fichas públicas antigas e inclui os novos rascunhos", async () => {
    await db.exec("reset role");
    try {
      await db.query("insert into vm_private.portal_waiting_for_publication values ($1)",[other]);
      await db.query("update characters set status='draft' where id in ($1,$2)",[pc,other]);
      await db.query("update characters set status='archived' where id=$1",[third]);
      const read = async () => await call("", "portal.syncCharacters") as {pc:string}[];
      expect((await read()).map(r=>r.pc)).toEqual([pc]);
      await db.query("update characters set status='published', visibility='private' where id=$1",[other]);
      expect((await read()).map(r=>r.pc)).toEqual([pc]);
      await db.query("update characters set visibility='public' where id=$1",[other]);
      expect((await read()).map(r=>r.pc)).toEqual([pc,other]);
    } finally {
      await db.query("update characters set status='published',visibility='public' where id in ($1,$2,$3)",[pc,other,third]);
      await db.exec("delete from vm_private.portal_waiting_for_publication; set role authenticated");
    }
  });
  it("edita retratos de linhagens sem cadastrá-las como clãs", async () => {
    await expect(db.exec("update lineage_portraits set portrait_path='x'")).rejects.toThrow();
    await db.exec("set role service_role");
    try {
      const kind="clans";
      const rows=await call("", "catalog.catalog", {kind}) as {id:string; revision:string; portraitOnly:boolean}[];
      for(const id of ["caitiff","thin_blood"]) {
        const row=rows.find(r=>r.id===id)!;
        expect(row.portraitOnly).toBe(true);
        const request={kind,id,revision:row.revision,slot:"portrait",path:"clans/"+id+"/foto.webp"};
        await call("", "catalog.catalogImage",request);
        await expect(call("", "catalog.catalogImage",request)).rejects.toThrow();
        await expect(call("", "catalog.saveCatalog",{kind,item:{id,name:id}})).rejects.toThrow();
      }
    } finally {await db.exec("set role authenticated");}
    expect((await db.query("select portrait_path from lineage_portraits where id='caitiff'")).rows[0])
      .toMatchObject({portrait_path:"clans/caitiff/foto.webp"});
  });
  it("restringe o catálogo, preserva imagens e recusa versões antigas", async () => {
    await expect(call(admin, "catalog.catalog", {kind:"npcs"})).rejects.toThrow();
    await db.exec("set role service_role");
    try {
      await expect(db.query("select portal_delivery('{}')")).rejects.toThrow();
      expect(await call("", "portal.read", { npc })).toMatchObject({ name: "Visível" });
      for (const [kind,item] of Object.entries({
        clans:{id:"teste", name:"Teste", disciplines:[], typical_affiliations:[], source_document:"Teste"},
        npcs:{id:uid(64),name:"Teste",slug:"teste",status:"draft",npc_group:"gerais",sort_order:0},
        locations:{id:uid(65),name:"Teste",slug:"teste",status:"draft",category:"ruas",facts:[],sort_order:0},
      })) {
        const create={kind,item,revision:null};
        await call("", "catalog.saveCatalog", create);
        await expect(call("", "catalog.saveCatalog", create)).rejects.toThrow();
        const rows=await call("", "catalog.catalog", {kind}) as {id:string;revision:string}[];
        const revision=rows.find(row=>row.id===item.id)!.revision;
        const image={kind,id:item.id,revision,slot:"portrait",path:"foto.webp"};
        await call("", "catalog.catalogImage", image);
        await expect(call("", "catalog.catalogImage", image)).rejects.toThrow();
        const fresh=await call("", "catalog.catalog", {kind}) as {id:string;revision:string}[];
        const update={kind,item:{...item,name:"Outro"},revision:fresh.find(row=>row.id===item.id)!.revision};
        await call("", "catalog.saveCatalog", update);
        await expect(call("", "catalog.saveCatalog", update)).rejects.toThrow();
      }
    } finally { await db.exec("set role authenticated"); }
  });
  const actor = { id: "vermillion-owner", name: "Chel" };
  const target = { pc, account: a };
  const change = { ...target, actor, score: -2, revision: "0", reason: "Quebra de protocolo" };
  it("reserva as operações ao servidor e limita a leitura do jogador", async () => {
    expect(await call(a, "court_status.read", { pc })).toBe(0);
    for (const user of [a, b, narrator, admin]) {
      await expect(call(user, "court_status.set", { ...change, previous: 0 })).rejects.toThrow();
      await expect(call(user, "court_status.history", { pc })).rejects.toThrow();
      await expect(call(user, "portal.status", change)).rejects.toThrow();
      await expect(call(user, "portal.read", target)).rejects.toThrow();
    }
    await expect(call(b, "court_status.read", { pc })).rejects.toThrow();
    await expect(db.query("select * from vm_private.court_status_log")).rejects.toThrow();
    await expect(db.query("select * from player_notes")).rejects.toThrow();
  });
  it("valida o dono, a versão e o histórico antes de gravar", async () => {
    await db.exec("set role service_role");
    try {
      expect(await call("", "portal.characters")).toContainEqual(expect.objectContaining(target));
      expect(await call("", "portal.players")).toContainEqual(expect.objectContaining({ account: a }));
      for (const diff of [{ account: b }, { score: -6 }, { score: 0 }, { reason: " " }, { pc: uid(500) }])
        await expect(call("", "portal.status", { ...change, ...diff })).rejects.toThrow();
      await call("", "portal.status", change);
      await expect(call("", "portal.status", change)).rejects.toThrow();
      expect(await call("", "portal.read", target)).toMatchObject({
        score: -2, events: [{ narrator: "Chel", previous: 0, score: -2, reason: change.reason }],
      });
    } finally {
      await db.exec("set role authenticated");
    }
    expect(await call(a, "court_status.read", { pc })).toBe(-2);
    expect(await call(b, "court_status.read", { pc: other })).toBe(0);
  });
  it("separa as notas de conta e personagem e rejeita respostas cruzadas e reenvios", async () => {
    await db.exec("set role service_role");
    try {
      const character = { ...target, actor, scope: "character", requestId: uid(777), category: "alliance", body: "Sigiloso" };
      const player = { account: a, actor, scope: "player", requestId: uid(778), category: "warning", body: "Conta" };
      await call("", "portal.note", character);
      await expect(call("", "portal.note", character)).rejects.toThrow();
      await call("", "portal.note", player);
      const reply = { ...player, requestId: uid(779), note: player.requestId, body: "Revisado" };
      await expect(call("", "portal.reply", { ...reply, account: b })).rejects.toThrow();
      await call("", "portal.reply", reply);
      expect(await call("", "portal.read", target)).toMatchObject({
        characterNotes: [{ author: "Chel", body: "Sigiloso" }],
        playerNotes: [{ body: "Conta", entries: [{ body: "Revisado" }] }],
      });
      expect(await call("", "portal.read", { account: b })).toMatchObject({ playerNotes: [] });
      const deletion = { account: a, actor, scope: "player", note: player.requestId, entries: 1 };
      await expect(call("", "portal.deleteNote", { ...deletion, entries: 0 })).rejects.toThrow();
      await expect(call("", "portal.deleteNote", { ...deletion, account: b })).rejects.toThrow();
      await call("", "portal.deleteNote", deletion);
      expect(await call("", "portal.read", target)).toMatchObject({ playerNotes: [] });
    } finally {
      await db.exec("set role authenticated");
    }
  });
});
describe("Isolamento da crônica", () => {
  it("bloqueia leitura direta das tabelas e visitantes", async () => {
    await expect(db.query("select * from vm_private.journal")).rejects.toThrow();
    await expect(call("", "whispers.history")).rejects.toThrow();
  });
  it("separa rascunhos, destaques, arquivo, exclusão e demonstrações", async () => {
    const w = {
      category: "Rumor",
      title: "Teste",
      body: "Texto",
      summary: "Resumo",
      status: "draft",
      pinned: true,
    };
    for (const user of [a, narrator]) await expect(call(user, "whispers.save", w)).rejects.toThrow();
    await call(admin, "whispers.save", w);
    expect(await call(a, "whispers.history")).toHaveLength(3);
    const rows = (await call(admin, "whispers.manage")) as { demo: boolean; id: string }[];
    const id = rows.find((r) => !r.demo)!.id;
    await call(admin, "whispers.save", { ...w, id, status: "published" });
    const recent = (await call(a, "whispers.recent")) as object[];
    expect(recent).toHaveLength(3);
    expect(recent[0]).toMatchObject({ title: "Teste" });
    expect(recent[0]).not.toHaveProperty("editor");
    await call(admin, "whispers.save", { ...w, id, status: "archived" });
    expect(await call(a, "whispers.history")).toHaveLength(3);
    await call(admin, "whispers.delete", { id });
  });
  it("valida os onze níveis, o motivo, os retratos públicos e a auditoria", async () => {
    const link = { pc, target: npc, reason: "motivo interno", score: 1 };
    for (const user of [a, narrator, admin]) {
      await expect(call(user, "bonds.rate", link)).rejects.toThrow();
      await expect(call(user, "bonds.admin", { pc })).rejects.toThrow();
      await expect(call(user, "portal.affinity", link)).rejects.toThrow();
    }
    const command = { ...link, actor: {id:"narrador",name:"Bea"}, account:a };
    const asWorker = async (op:string, values:Record<string,unknown>) => {
      await db.exec("set role service_role");
      try { return await call("", "portal."+op, values); }
      finally { await db.exec("set role authenticated"); }
    };
    const read = async () => await asWorker("read",{pc, account:a}) as {
      affinities:{id:string;revision:string|null}[]; affinityHistory:object[];
    };
    for (const diff of [{ score:-6 },{score:6},{score:0.1},{reason:"  "},{target:secret},{account:b}])
      await expect(asWorker("affinity",{...command,revision:null,...diff})).rejects.toThrow();
    let revision:string|null=null;
    for (let score=-5;score<=5;score++) {
      expect(trustLabel(score)).toContain(String(score));
      const update={...command,score,revision};
      await asWorker("affinity",update);
      await expect(asWorker("affinity",update)).rejects.toThrow();
      revision=(await read()).affinities.find(n=>n.id===npc)!.revision;
      const data = (await call(a, "bonds.list", { pc })) as { npcs: object[] };
      expect(data.npcs).toEqual([{ score, id: npc, name: "Visível", path: "foto.webp" }]);
    }
    await expect(call(b, "bonds.list", { pc })).rejects.toThrow();
    await asWorker("affinity",{...command,score:null,revision});
    expect(await call(a,"bonds.list",{pc})).toMatchObject({npcs:[]});
    const audit=(await read()).affinityHistory;
    expect(audit).toHaveLength(12);
    expect(audit[0]).toMatchObject({previous:5,score:null,author:"Bea",reason:"motivo interno"});
  });
  it("mantém relações unilaterais", async () => {
    const data = { pc, target: other, note: "privado", kind: "Aliado" };
    await call(a, "bonds.link", data);
    await expect(call(b, "bonds.link", data)).rejects.toThrow();
    expect(JSON.stringify(await call(b, "bonds.list", { pc: other }))).not.toContain("privado");
    await call(a, "bonds.link", { ...data, kind: "Relação personalizada", custom: "Confidente" });
    expect(JSON.stringify(await call(a, "bonds.list", { pc }))).toContain("Confidente");
    await call(a, "bonds.unlink", data);
    expect(JSON.stringify(await call(a, "bonds.list", { pc }))).not.toContain("Confidente");
  });
  it("diário público exige autorização do dono e personagem publicado", async () => {
    const task = "journal_visibility.";
    const id = uid(995);
    await call(a, "journal.save", { pc, id, title: "Dia", body: "Texto", pinned: true, category: "", revision: 0 });
    expect(await call("", task + "read", { pc })).toBeNull();
    await expect(call(admin, task + "publish", { pc })).rejects.toThrow();
    await call(a, task + "publish", { pc });
    await db.exec("set role anon");
    expect(await call("", task + "read", { pc })).toEqual([
      { title: "Dia", body: "Texto", created: expect.any(String) },
    ]);
    await db.exec("set role authenticated");
    expect(await call(b, task + "read", { pc: other })).toBeNull();
    await db.exec("reset role");
    await db.query("update characters set visibility='private' where id=$1", [pc]);
    await db.exec("set role authenticated");
    expect(await call(b, task + "read", { pc })).toBeNull();
    await db.exec("reset role");
    await db.query("update characters set visibility='public' where id=$1", [pc]);
    await db.exec("set role authenticated");
    await call(a, task + "hide", { pc });
    expect(await call(b, task + "read", { pc })).toBeNull();
    await call(a, "journal.delete", { pc, id, revision: 1 });
  });
  it("o diário não tem exceção para staff nem sobrescreve revisões", async () => {
    const data = { id: note, pc, title: "", category: "", body: "Texto", pinned: true, revision: 0 };
    await call(a, "journal.save", data);
    for (const user of [admin, narrator, b]) {
      await expect(call(user, "journal.list", { pc })).rejects.toThrow();
      await expect(call(user, "journal.delete", { ...data, revision: 1 })).rejects.toThrow();
    }
    await call(a, "journal.save", { ...data, body: "Editado", revision: 1 });
    await expect(call(a, "journal.save", { ...data, revision: 1 })).rejects.toThrow();
    expect(await call(a, "journal.list", { pc })).toMatchObject([{ body: "Editado", revision: 2 }]);
    await call(a, "journal.delete", { ...data, revision: 2 });
    expect(await call(a, "journal.list", { pc })).toEqual([]);
  });
  it("isola a caixa pessoal, inclusive de administradores", async () => {
    const thread = await call(a, "mail.send", { pc, target: other, body: "Olá" });
    expect(await call(b, "mail.unread", { pc: other })).toBe(1);
    await expect(call(b, "mail.send", { pc, target: third, body: "falso" })).rejects.toThrow();
    await expect(call(admin, "mail.history", { team: true, thread })).rejects.toThrow();
    await expect(call(outsider, "mail.history", { pc: third, thread })).rejects.toThrow();
    const messages = (await call(b, "mail.history", { pc: other, thread })) as { seq: number }[];
    expect(messages[0]).toMatchObject({ mine: false, body: "Olá" });
    await call(b, "mail.read", { pc: other, thread, through: messages[0].seq });
    expect(await call(b, "mail.unread", { pc: other })).toBe(0);
    await call(b, "mail.archive", { pc: other, thread, archived: true });
    expect(await call(b, "mail.inbox", { pc: other })).toMatchObject([{ archived: true }]);
  });
  it("exige delegação, oculta operador e separa IC de OOC", async () => {
    const msg = { team: true, npc, target: pc, body: "Encontro" };
    for (const user of [b, narrator]) await expect(call(user, "mail.send", msg)).rejects.toThrow();
    await expect(call(admin, "mail.send", { ...msg, npc: secret })).rejects.toThrow();
    await call(admin, "mail.assign", { target: narrator, npc, enable: true });
    const thread = await call(narrator, "mail.send", msg);
    expect(JSON.stringify(await call(a, "mail.history", { pc, thread }))).not.toContain(narrator);
    await call(a, "mail.send", { pc, thread, body: "Resposta" });
    expect(await call(narrator, "mail.inbox", { team: true })).toMatchObject([
      { mode: "IC", unread: 1, preview: "Resposta" },
    ]);
    await call(admin, "mail.assign", { target: narrator, npc, enable: false });
    await expect(call(narrator, "mail.history", { team: true, thread })).rejects.toThrow();
    const direct = await call(narrator, "mail.send", { team: true, target: pc, body: "Convite" });
    await call(a, "mail.send", { pc, thread: direct, body: "Confirmado" });
    expect(await call(narrator, "mail.inbox", { team: true })).toMatchObject([{ mode: "OOC", preview: "Confirmado" }]);
  });
  it("limita o envio por autor", async () => {
    for (let i = 0; i < 24; i++) await call(outsider, "mail.send", { pc: third, target: pc, body: "Olá" });
    await expect(call(outsider, "mail.send", { pc: third, target: pc, body: "Excesso" })).rejects.toThrow();
  });
});

describe("Categorias do diário", () => {
  it("organiza categorias privadas sem apagar o texto e protege revisões antigas", async () => {
    const data = {
      pc,
      id: uid(153),
      title: "Noite",
      body: "Memória",
      category: "Sonhos",
      pinned: true,
      revision: 0,
    };
    const category = (op: string, extra = {}) => call(a, "journal_categories." + op, { pc, ...extra });
    await category("create", { name: "Sonhos", icon: "Moon" });
    await category("create", { name: "Planos", icon: "Star" });
    await call(a, "journal.save", data);
    for (const user of [admin, b, narrator])
      await expect(call(user, "journal_categories.list", { pc })).rejects.toThrow();
    expect(await category("up", { original: "Planos" })).toMatchObject([{ name: "Planos" }, { name: "Sonhos" }]);
    await category("rename", { original: "Sonhos", name: "Ecos", icon: "Feather" });
    expect(await call(a, "journal.list", { pc })).toMatchObject([{ category: "Ecos", revision: 2 }]);
    await expect(call(a, "journal.save", { ...data, revision: 1 })).rejects.toThrow();
    await category("delete", { original: "Ecos" });
    expect(await call(a, "journal.list", { pc })).toMatchObject([{ category: "", pinned: true, body: "Memória" }]);
    expect(await category("list")).toEqual([{ name: "Planos", icon: "Star" }]);
  });
});

describe("Central por identidade", () => {
  const player = "p:" + pc,
    second = "p:" + other,
    extra = "p:" + third,
    face = "n:" + npc;
  const api = (user: string, actor: string, op: string, p: Record<string, unknown> = {}) =>
    call(user, "communications." + op, { actor, ...p });
  const pa = (op: string, p = {}) => api(a, player, op, p);
  const pb = (op: string, p = {}) => api(b, second, op, p);
  const npcOp = (op: string, p = {}) => api(admin, face, op, p);
  it("isola rascunhos, caixas, encaminhamentos e respostas", async () => {
    const msg = { subject: "Assunto", body: "**Teste**", to: [second, extra] };
    const draft = await pa("draft", msg);
    expect(await pb("list")).toMatchObject({ drafts: [] });
    const thread = await pa("email", { ...msg, draft });
    expect(await pa("list")).toMatchObject({ drafts: [] });
    const [letter] = (await pb("history", { thread })) as { seq: number }[];
    await pb("archive", { id: letter.seq, value: true });
    await pb("star", { id: letter.seq, value: true });
    expect(await pa("history", { thread })).toMatchObject([{ archived: false, starred: false }]);
    await pb("email", { ...msg, to: [player], reply: letter.seq });
    expect(await pa("history", { thread })).toHaveLength(2);
    expect(await api(outsider, extra, "history", { thread })).toHaveLength(1);
    const forward = await pb("email", { ...msg, to: [extra] });
    expect(forward).not.toBe(thread);
    expect(await pa("history", { thread: forward })).toEqual([]);
    await expect(api(b, player, "list")).rejects.toThrow();
    await expect(api(a, face, "sms", { body: "oi", to: [second] })).rejects.toThrow();
    expect(JSON.stringify(await pa("directory"))).not.toContain(secret);
  });
  it("registra leitura, digitação, respostas, reações e exclusão", async () => {
    const room = await pa("sms", { to: [second], body: "oi" });
    const [m] = (await pb("history", { room })) as { seq: number }[];
    const id = m.seq;
    await pb("typing", { room, value: true });
    expect(JSON.stringify(await pa("list"))).toContain('"typing":true');
    await pb("read", { room, id });
    await pb("reaction", { room, id, body: "❤️" });
    expect(await pa("history", { room })).toMatchObject([{ receipt: true, reactions: [{ person: second }] }]);
    await pb("reaction", { room, id, body: "❤️" });
    await pb("sms", { room, reply: id, body: "🦇" });
    expect(await pa("history", { room })).toMatchObject([{ reactions: [] }, { reply: id }]);
    await expect(pb("edit", { room, id, body: "forjado" })).rejects.toThrow();
    await pa("edit", { room, id, body: "mudou" });
    await pa("delete", { room, id });
    expect(await pb("history", { room })).toMatchObject([{ removed: true, body: "" }, { body: "🦇" }]);
  });
  it("protege grupos e convites de NPC, mídias, pesquisa, pins e reentrada", async () => {
    const room = await pa("group", { title: "Isolado", to: [second, face] });
    const file = uid(80);
    await db.exec(
      "reset role;insert into public.vm_mail_files(id,account,person,mime,filename) values('" +
        file +
        "','" +
        a +
        "','" +
        player +
        "','image/webp','foto');set role authenticated",
    );
    await pa("sms", { room, body: "anterior", files: [file] });
    const id = ((await pa("history", { room })) as { seq: number }[])[1].seq;
    await pa("pin", { room, id, value: true });
    await expect(pa("add", { room, target: second })).rejects.toThrow();
    await pb("accept", { room });
    expect(await pb("history", { room, filter: "pins" })).toEqual([]);
    await expect(pb("file", { file })).rejects.toThrow();
    await expect(pb("reaction", { room, id, body: "🔥" })).rejects.toThrow();
    await expect(pb("promote", { room, target: second, value: true })).rejects.toThrow();
    expect(await npcOp("history", { room })).toEqual([]);
    await npcOp("accept", { room });
    await npcOp("sms", { room, body: "boas" });
    expect(JSON.stringify(await pb("history", { room }))).not.toContain(admin);
    await pa("promote", { room, target: second, value: true });
    await pb("remove", { room, target: face });
    await pb("leave", { room });
    await pa("sms", { room, body: "depois" });
    expect(await npcOp("history", { room })).toEqual([]);
    await pa("add", { room, target: second });
    await pb("accept", { room });
    expect(await pb("history", { room })).toHaveLength(1);
  });

  it("valida permissões do grupo, recusas, menções, bloqueios e silenciamento", async () => {
    const room = await pa("group", { title: "Teste de regras", to: [second, face] });
    await npcOp("reject", { room });
    await expect(npcOp("accept", { room })).rejects.toThrow();
    await pb("accept", { room });
    await expect(pb("configure", { room, title: "Não permitido" })).rejects.toThrow();
    await pa("configure", { room, title: "Alterado", locked: true, open_edit: true, open_add: true });
    await pb("configure", { room, title: "Novo título", locked: false });
    await expect(pb("sms", { room, body: "Tentativa" })).rejects.toThrow();
    await pb("add", { room, target: face });
    await pa("sms", { room, body: "@08 reunião" });
    const before = (await pb("counts")) as { alerts: number };
    expect(before.alerts).toBeGreaterThan(0);
    await pb("mute", { room, value: true });
    await pb("archiveRoom", { room, value: true });
    const quiet = await pb("counts");
    await pa("sms", { room, body: "@08 outra reunião" });
    expect(await pb("counts")).toEqual(quiet);
    await expect(pa("leave", { room })).rejects.toThrow();
    await pa("remove", { room, target: second });
    await expect(pb("typing", { room, value: true })).rejects.toThrow();
    await expect(pb("sms", { room, body: "Sem acesso" })).rejects.toThrow();
  });
  it("restringe sinais de atualização, contas alternativas e identidades narrativas", async () => {
    const identities = (await call(admin, "communications.identities")) as { id: string }[];
    expect(identities.some((i) => i.id === face)).toBe(true);
    const speaker = identities.find((i) => i.id.startsWith("s:"))!.id;
    await api(admin, speaker, "email", { subject: "Circular", body: "Comunicado", to: [player, second] });
    await expect(api(a, speaker, "list")).rejects.toThrow();
    await expect(api(a, player.toUpperCase(), "list")).rejects.toThrow();
    await expect(api(a, player, "audit")).rejects.toThrow();
    expect(await api(admin, speaker, "audit")).toEqual(expect.any(Array));
    await db.query("select set_config('test.actor',$1,false)", [a]);
    expect((await db.query("select person from public.vm_comm_updates")).rows).toEqual([{ person: player }]);
    await expect(db.query("select * from public.vm_mail_files")).rejects.toThrow();
    await db.exec(
      "reset role;update characters set owner_id='" + a + "' where id='" + other + "';set role authenticated",
    );
    const thread = await pa("email", { subject: "Individual", body: "Privado", to: [extra] });
    expect(await api(a, second, "history", { thread })).toEqual([]);
    expect(await api(a, second, "list", { search: "Individual" })).toMatchObject({ mail: [] });
  });
});
