import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";

const db = new PGlite();
const uid = (n: number) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const login = (user: number, session: number) => db.exec(`
  set request.viewer = '${uid(user)}';
  set request.session = '${uid(session)}';
  set role authenticated;
`);
async function intro(op = "pending", user = 1) {
  const { rows } = await db.query<{ result: unknown }>(
    "select public.vm_intro($1, $2::jsonb) as result",
    [op, JSON.stringify({ account: uid(user), seconds: 38 })],
  );
  return rows[0].result;
}

beforeAll(async () => {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema vm_private;
    create function auth.uid() returns uuid language sql as $$
      select current_setting('request.viewer')::uuid $$;
    create function auth.jwt() returns jsonb language sql as $$
      select jsonb_build_object('session_id', current_setting('request.session')) $$;
    create table auth.sessions(id uuid primary key);
    create table profiles(id uuid primary key);
    create table chronicles(id int primary key, slug text);
    create table chronicle_memberships(user_id uuid, role text, chronicle_id int);
    insert into chronicles values(1,'vermillion'),(2,'outra');
    insert into profiles values ('${uid(1)}');
    insert into auth.sessions select ('00000000-0000-4000-8000-' || lpad(n::text,12,'0'))::uuid from generate_series(1,9) n;
  `);
  for (const file of ["20261216000002_vm_intro", "20261216000006_admin_intro"]) {
    await db.exec(readFileSync("supabase/migrations/" + file + ".sql", "utf8"));
  }
  await db.exec(`
    insert into profiles values ('${uid(2)}'), ('${uid(3)}');
    insert into chronicle_memberships values
      ('${uid(1)}','admin',1), ('${uid(2)}','player',1),
      ('${uid(3)}','storyteller',1), ('${uid(3)}','admin',2);
  `);
});
afterAll(() => db.close());

it("exibe para admin antigo por login, preservando sessões simultâneas e a tela sem trailer", async () => {
  await login(1, 1);
  expect(await intro()).toEqual({ account: uid(1), session: uid(1), seconds: 0, trailer: null });
  await intro("progress");
  await login(1, 2);
  expect(await intro()).toMatchObject({ seconds: 0 });
  await intro("finish");
  await intro("progress");
  expect(await intro()).toBeNull();
  await login(1, 1);
  expect(await intro()).toMatchObject({ seconds: 38 });
  await intro("finish");
  expect(await intro()).toBeNull();
  await login(1, 3);
  expect(await intro()).toMatchObject({ seconds: 0 });
  await expect(intro("finish", 2)).rejects.toThrow();
});

it.each([2, 3])("mantém uma única exibição para a conta %i sem administração local", async user => {
  await login(user, user * 2);
  expect(await intro()).toEqual({ account: uid(user), seconds: 0, trailer: null });
  await intro("finish", user);
  await login(user, user * 2 + 1);
  expect(await intro()).toBeNull();
  await expect(intro("config")).rejects.toThrow();
});
