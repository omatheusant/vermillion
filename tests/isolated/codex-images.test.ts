import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";
import { resolver, type Published, type Revision } from "../../src/lib/codex-images";

const db = new PGlite();
const uid = (n: number) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const path = (n: number) => uid(1) + "/" + uid(n) + ".webp";
const login = (n: number) => db.exec("set request.viewer = '" + uid(n) + "'; set role " + (n ? "authenticated" : "anon"));
async function rpc<T>(op: string, params: Record<string, unknown>) {
  return (await db.query<{ result: T }>("select public.vm_codex_images($1,$2::jsonb) as result", [op, JSON.stringify(params)])).rows[0].result;
}
const upload = (name: string) => db.query("insert into storage.objects values ('codex-images',$1)", [name]);
const readable = async (name: string) => (await db.query("select name from storage.objects where name=$1", [name])).rows.length;

beforeAll(async () => {
  await db.exec(`
    create role authenticated; create role anon;
    create schema storage; create schema vm_private; create schema auth;
    create function auth.uid() returns uuid language sql as $$select current_setting('request.viewer')::uuid$$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
    create table storage.objects(bucket_id text,name text primary key);
    alter table storage.objects enable row level security;
    grant usage on schema storage,auth to anon,authenticated;
    grant select,insert,update,delete on storage.objects to anon,authenticated;
    create table profiles(id uuid,username text);
    create table chronicle_memberships(user_id uuid,role text,chronicle_id int);
    create table chronicles(id int,slug text);
    create table reference_clans(id text);
    create table lineage_portraits(id text);
    insert into lineage_portraits values ('caitiff'), ('thin_blood');
    create table public_characters(id text);
    create table npcs(id text,status text,gallery_paths text[]);
    create table locations(id text,status text,gallery_paths text[]);
    insert into chronicles values(1,'vermillion'),(2,'other');
    insert into profiles values('${uid(1)}','gestora');
    insert into chronicle_memberships values ('${uid(1)}','admin',1),('${uid(2)}','storyteller',1),
      ('${uid(3)}','player',1),('${uid(3)}','admin',2);
    insert into reference_clans values ('clan');
    insert into public_characters values ('pc');
    insert into npcs values ('npc','published','{a,b}');
    insert into locations values ('place','published','{a,b}');
  `);
  await db.exec(readFileSync("supabase/migrations/20261217000001_codex_images.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/20261224000001_codex_lineages.sql", "utf8"));
}, 30000);
afterAll(() => db.close());

const cases = [
  ["clas", "clan", "portrait"], ["condenados", "pc", "portrait"], ["npcs", "npc", "portrait"],
  ["clas", "caitiff", "portrait"], ["clas", "thin_blood", "portrait"],
  ["npcs", "npc", "vampire"], ["npcs", "npc", "gallery:b"], ["locais", "place", "cover"],
  ["locais", "place", "gallery:a"], ["londres", "anarchs", "banner"],
];
it.each(cases)("publica e restaura %s / %s / %s", async (category, id, slot) => {
  await login(1);
  const n = cases.findIndex(c => c[0] === category && c[1] === id && c[2] === slot) * 3 + 10;
  const original = path(n), first = path(n + 1), second = path(n + 2);
  for (const name of [original, first, second]) await upload(name);
  const params = { category, id, slot, label: "Item" };
  await rpc("save", { ...params, revision: 0, original, image: first });
  const [row] = await rpc<Revision[]>("history", params);
  expect(row).toMatchObject({ username: "gestora", previous: original, image: first, restored: false });
  await rpc("save", { ...params, revision: row.revision, image: second });
  await expect(rpc("restore", { ...params, revision: row.revision, version: 0 })).rejects.toThrow("stale");
  for (const viewer of [0, 3]) {
    await login(viewer);
    const resolve = resolver(await rpc<Published>("published", { category }));
    expect(resolve(id, slot, null)).toBe("/api/codice/" + second);
    expect(await readable(second)).toBe(1);
    expect(await readable(first)).toBe(0);
    expect(await readable(original)).toBe(0);
  }
  await login(1);
  const [latest] = await rpc<Revision[]>("history", params);
  await rpc("restore", { ...params, revision: latest.revision, version: row.revision });
  const [restored] = await rpc<Revision[]>("history", params);
  expect(restored).toMatchObject({ previous: second, image: first, restored: true });
  await rpc("restore", { ...params, revision: restored.revision, version: 0 });
  const log = await rpc<Revision[]>("history", params);
  expect(log).toHaveLength(4);
  expect(log[0].image).toBe(original);
  expect(await readable(second)).toBe(1);
});
it.each([0, 2, 3])("bloqueia alteração, upload e histórico para a sessão %i", async user => {
  await login(user);
  for (const op of ["save", "restore", "history"]) await expect(rpc(op, { category: "clas" })).rejects.toThrow();
  await expect(upload(uid(user) + "/" + uid(89) + ".webp")).rejects.toThrow();
  await expect(db.query("select * from vm_private.codex_images")).rejects.toThrow();
});
it("retira o acesso ao despublicar e impede restauração cruzada", async () => {
  await login(1);
  const [npc] = await rpc<Revision[]>("history", { category: "npcs", id: "npc", slot: "portrait" });
  await expect(rpc("restore", { category: "npcs", id: "npc", slot: "portrait", revision: npc.revision, version: 1 })).rejects.toThrow();
  await db.exec("reset role; update npcs set status='draft'");
  await login(0);
  expect(await rpc("published", { category: "npcs" })).toEqual([]);
  expect(await readable(npc.image!)).toBe(0);
});
