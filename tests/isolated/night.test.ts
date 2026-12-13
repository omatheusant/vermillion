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
  for (const f of readdirSync("supabase/migrations")
    .filter((s) => s.includes("_vm_"))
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
    await db.query("insert into characters values($1,$2,$3,$4,'published','public')", [
      id,
      realm,
      user,
      id.slice(-2),
    ]);
  await db.query(
    "insert into npcs values($1,$2,'Visível','published','foto.webp'),($3,$2,'Oculto','draft',null)",
    [npc, realm, secret],
  );
  await db.exec("set role authenticated");
}, 30000);
afterAll(async () => {
  await db.close();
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
    for (const user of [a, narrator]) await expect(call(user, "bonds.rate", link)).rejects.toThrow();
    for (const diff of [{ score: -6 }, { score: 6 }, { score: 0.1 }, { reason: "  " }, { target: secret }])
      await expect(call(admin, "bonds.rate", { ...link, ...diff })).rejects.toThrow();
    for (let score = -5; score <= 5; score++) {
      expect(trustLabel(score)).toContain(String(score));
      await call(admin, "bonds.rate", { ...link, score });
      const data = (await call(a, "bonds.list", { pc })) as { npcs: object[] };
      expect(data.npcs).toEqual([{ score, id: npc, name: "Visível", path: "foto.webp" }]);
    }
    await expect(call(b, "bonds.list", { pc })).rejects.toThrow();
    await expect(call(narrator, "bonds.admin", { pc })).rejects.toThrow();
    expect(await call(b, "bonds.list", { pc: other })).toMatchObject({ npcs: [] });
    await call(admin, "bonds.remove", link);
    const audit = (await call(admin, "bonds.admin", { pc })) as { history: object[] };
    expect(audit.history).toHaveLength(12);
    expect(audit.history[0]).toMatchObject({ previous: 5, score: null, changed_by: admin });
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
    expect(await call(narrator, "mail.inbox", { team: true })).toMatchObject([
      { mode: "OOC", preview: "Confirmado" },
    ]);
  });
  it("limita o envio por autor", async () => {
    for (let i = 0; i < 24; i++) await call(outsider, "mail.send", { pc: third, target: pc, body: "Olá" });
    await expect(call(outsider, "mail.send", { pc: third, target: pc, body: "Excesso" })).rejects.toThrow();
  });
});
