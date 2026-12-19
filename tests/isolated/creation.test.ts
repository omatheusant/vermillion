import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";

const db = new PGlite();
const person = (n:number) => "abcde00" + n + "-0000-4000-8000-000000000000";
const owner = person(1);
const login = (n:number) => db.exec(`reset role; set request.viewer='${person(n)}'; set role authenticated;`);
const sql = async (query:string) => (await db.query(query)).rows;
let id: string;
beforeAll(async () => {
  await db.exec(`
    create role authenticated; create role anon; create role service_role;
    create schema auth;
    create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select current_setting('request.viewer',true)::uuid $$;
    grant usage on schema auth to authenticated,anon;
    alter default privileges in schema public grant all on tables to authenticated,anon;
  `);
  for (const file of readdirSync("supabase/migrations").sort()) {
    if (!/^(2026111612000[1-8]|202611161[34]|2026111710000[12]|20261122110001|20261216000004)/.test(file)) continue;
    await db.exec(readFileSync("supabase/migrations/"+file,"utf8").replace("create extension if not exists pgcrypto;",""));
  }
  await db.exec(`
    insert into auth.users(id) values ('${owner}'),('${person(2)}'),('${person(3)}'),('${person(4)}');
    update chronicle_memberships set role='storyteller' where user_id='${person(2)}';
    delete from chronicle_memberships where user_id='${person(4)}';
    insert into chronicles(name,slug) values('Outra','outra');
    insert into chronicle_memberships(user_id,role,chronicle_id)
      select '${person(4)}','admin',id from chronicles where slug='outra';
  `);
  await login(1);
  id = (await db.query<{id:string}>("select (create_character_draft(id,'Kayn')).id from chronicles where slug='vermillion'")).rows[0].id;
});
afterAll(() => db.close());

it("protege o clã confirmado e as origens de XP mesmo em chamadas diretas", async () => {
  const line = (version:number,clan:string,sect="independent") =>
    sql(`select save_character_lineage('${id}',${version},'clan','${clan}',null,'2020-11-19','${sect}','1998-11-20',21::smallint)`);
  await expect(line(1,"brujah","sabbat")).rejects.toThrow(/restrita/);
  await line(1,"tzimisce");
  await expect(line(1,"brujah")).rejects.toThrow(/outro lugar/);
  await expect(sql(`update characters set clan_id='brujah' where id='${id}'`)).rejects.toThrow();
  await expect(sql(`select submit_character_for_review('${id}')`)).rejects.toThrow();
  const buy = () => sql(`select commit_character_creation('${id}','${owner}',2,4,
    '{"skills":[{"skillId":"medicine","value":2}],"specs":[{"origin":"xp","label":"Cirurgia","skillId":"medicine"}]}'::jsonb)`);
  await expect(buy()).rejects.toThrow(/permission denied/);
  await db.exec(`reset role; insert into xp_ledger(character_id,delta,reason,category,created_by,applied_at)
    values('${id}',2,'teste','grant','${owner}',now())`);
  await expect(buy()).rejects.toThrow(/Saldo/);
  await db.exec("update xp_ledger set delta=3");
  await buy();
  await expect(buy()).rejects.toThrow(/desatualizada/);
  expect(await sql("select delta from xp_ledger where delta<0")).toEqual([{delta:-3}]);
  await db.exec(`insert into character_disciplines(character_id,discipline_id,value) values
    ('${id}','dominate',1),('${id}','protean',2)`);
  await login(1);
  await line(3,"ventrue");
  expect(await sql("select discipline_id from character_disciplines")).toEqual([{discipline_id:"dominate"}]);
});

it("grava escolhas duas vezes sem acumular efeitos e protege o envio", async () => {
  await db.exec("reset role");
  const save = (version:number) => sql(`select commit_character_creation('${id}','${owner}',${version},5,
    '{"reviewed":true,"picks":[{"disciplineId":"dominate","value":1},{"disciplineId":"fortitude","value":2}],
      "choices":{"hunt":{"type":"sandman","discipline":"obfuscate","specialty":"medicine","answers":{"income":"Posse"}},"saved":{},"powers":[],"ritual":"","ceremony":""}}')`);
  await save(4);
  await save(5);
  expect(await sql("select sum(value)::int total from character_disciplines")).toEqual([{total:3}]);
  expect(await sql("select creation_choices#>>'{hunt,type}' method from character_details")).toEqual([{method:"sandman"}]);
  expect(await sql("select count(*)::int total from character_specializations")).toEqual([{total:1}]);
  await login(1);
  await sql(`select save_character_story('${id}',6,p_human_history=>'SEGREDO-7492',p_public_story=>'Resumo escolhido')`);
  await db.exec("reset role");
  await sql(`select commit_character_creation('${id}','${owner}',7,9,'{}')`);
  await expect(save(7)).rejects.toThrow(/indisponível/);
  await login(1);
  await expect(sql(`select save_character_story('${id}',7)`)).rejects.toThrow();
});

it("somente dono e staff da crônica leem a história privada, inclusive após retirar o resumo", async () => {
  await login(2);
  await db.exec(`reset role; set vermillion.via_rpc='on';
    update characters set status='published',visibility='public';

    set vermillion.via_rpc='off'`);
  expect(await sql("select delta from xp_ledger where approved_by is not null and applied_at is not null")).toEqual([{delta:-3}]);
  for (const viewer of [1,2,3,4]) {
    await login(viewer);
    const payload = await sql("select * from public_characters");
    expect(JSON.stringify(payload)).not.toContain("SEGREDO-7492");
    expect(JSON.stringify(payload).includes("Resumo escolhido")).toBe(viewer!==4);
    expect(JSON.stringify(await sql("select * from character_details")).includes("SEGREDO-7492")).toBe(viewer<=2);
    if (viewer>2) {
      await expect(sql(`select export_character_json('${id}')`)).rejects.toThrow();
      await expect(sql(`select build_character_snapshot('${id}')`)).rejects.toThrow();
    }
  }
  await db.exec("reset role; set request.viewer='00000000-0000-0000-0000-000000000000'; set role anon;");
  expect(await sql("select public_story from public_characters")).toEqual([{public_story:null}]);
  await expect(sql(`select export_character_json('${id}')`)).rejects.toThrow();
  await login(1);
  await sql(`select update_character_profile('${id}',(select version from characters where id='${id}'),'Desempregado','')`);
  await login(3);
  expect(await sql("select public_story,occupation from public_characters")).toEqual([{ public_story:null, occupation:"Desempregado" }]);
});
