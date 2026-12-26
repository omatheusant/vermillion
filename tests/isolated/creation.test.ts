import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";
import entries from "../../src/domain/v5/advantages-guide.json";
import { advantageIssues, matchesAdvantage } from "../../src/domain/v5/advantage-rules";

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
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.viewer',true),'')::uuid $$;
    grant usage on schema auth to authenticated,anon;
    alter default privileges in schema public grant all on tables to authenticated,anon;
  `);
  for (const file of readdirSync("supabase/migrations").sort()) {
    if (!/^(2026111612000[1-8]|202611161[34]|2026111710000[12]|20261119100001|20261122110001|20261216000004|20261219000001|20261220000001|2026122200000[34]|2026122400000[456])/.test(file)) continue;
    if (file.startsWith("20261220000001")) await db.exec(`
      create schema vm_private;
      create schema storage;
      create table storage.objects(bucket_id text, name text);
      alter table storage.objects enable row level security;
      create function storage.foldername(text) returns text[] language sql as $$ select string_to_array($1,'/') $$;
      create policy media_storage_delete_own on storage.objects for delete using (false);
      create policy media_storage_select_portrait on storage.objects for select using (false);
      grant usage on schema storage to authenticated;
      grant select on storage.objects to authenticated;
      create table social_profiles(id uuid, character_id uuid, chronicle_id uuid);
      create function is_chronicle_member(uuid) returns boolean language sql security definer as $$
        select exists(select from chronicle_memberships where chronicle_id=$1 and user_id=auth.uid())
      $$;
    `);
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

it.each(["clan","caitiff","thin_blood"])("%s preserva os campos públicos e mostra apenas a linhagem apresentada na galeria e no Darkgram", async (lineage) => {
  const realClan = lineage === "clan" ? "brujah" : null;
  for (const mask of realClan ? [null] : [null, "brujah", "toreador"]) {
    await db.exec("begin");
    try {
      await login(1);
      await db.query(`select save_character_lineage($1,1,$3,p_clan_id=>$4,p_sect=>'camarilla',p_public_clan_id=>$2,p_suspect_sect=>' Camarilla ')`, [id, mask, lineage, realClan]);
      expect(await sql("select suspect_sect from character_details")).toEqual([{suspect_sect:lineage === "caitiff" ? "Camarilla" : null}]);
      expect(await sql("select lineage, clan_id from characters")).toEqual([{lineage, clan_id:realClan}]);
      await db.exec(`reset role; set vermillion.via_rpc='on';
        update character_details set ambition='SEGREDO', desire='SEGREDO', real_name='PRIVADO',
          distinguishing_features='Marca', appearance='Descrição', personality='Calma', public_story='Resumo',
          concept='Conceito', occupation='Artista', nationality='Brasileira', social_name='Nome social', private_notes='PRIVADO';
        update characters set name='Vito Sinclair', status='published', visibility='public';
        insert into media_assets(owner_id,character_id,storage_path,mime_type,kind)
          select owner_id,id,'avatar.png','image/png','portrait' from characters;
        insert into storage.objects values ('media','avatar.png');
        insert into social_profiles select id,id,chronicle_id from characters;`);
      for (const role of ["owner","storyteller","admin"]) {
        if (role === "admin") await db.exec(`reset role; update chronicle_memberships set role='admin' where user_id='${person(2)}'`);
        await login(role === "owner" ? 1 : 2);
        expect(await sql("select lineage,clan_id,public_clan_id,ambition,real_name from characters join character_details on character_id=characters.id"))
          .toEqual([{lineage,clan_id:realClan,public_clan_id:mask,ambition:"SEGREDO",real_name:"PRIVADO"}]);
      }
      await db.exec("reset role; set request.viewer=''; set role anon");
      expect(await sql("select * from characters")).toEqual([]);
      expect(await sql("select * from character_details")).toEqual([]);
      const expected = { name:"Vito Sinclair", sect:null, ambition:null, desire:null, distinguishing_features:"Marca",
        appearance:"Descrição", personality:"Calma", public_story:"Resumo", concept:"Conceito", occupation:"Artista",
        nationality:"Brasileira", social_name:"Nome social", lineage:mask ? "clan" : lineage, clan_id:mask ?? realClan };
      const guest = await sql("select * from public_characters");
      expect(guest).toMatchObject([expected]);
      expect(JSON.stringify(guest)).not.toMatch(/SEGREDO|PRIVADO/);
      await login(4);
      expect(await sql("select * from character_details")).toEqual([]);
      await login(3);
      const visible = await sql("select * from public_characters");
      expect(visible).toMatchObject([expected]);
      expect(JSON.stringify(visible)).not.toContain("PRIVADO");
      expect(JSON.stringify(visible)).not.toContain("SEGREDO");
      expect(await sql("select * from characters")).toEqual([]);
      expect(await sql("select suspect_sect from character_details")).toEqual([]);
      expect((await sql("select * from public_characters"))[0]).not.toHaveProperty("suspect_sect");
      expect(await sql("select name from storage.objects")).toEqual([{name:"avatar.png"}]);
      expect(await sql("select lineage,clan_id from public_characters")).toEqual([
        {lineage: mask ? "clan" : lineage, clan_id: mask ?? realClan}
      ]);
      expect(await sql(`select clan_id from darkgram_profile_meta(array['${id}']::uuid[])`))
        .toEqual([{clan_id:mask ?? realClan ?? lineage}]);
    } finally {
      await db.exec("rollback");
    }
  }
});

it("oferece todos os verbetes do guia na ficha do jogador", async () => {
  const { rows } = await db.query<{name:string; kind:string; dots_min:number; dots_max:number}>(
    "select name,kind,dots_min,dots_max from reference_advantages"
  );
  const names = rows.map(row => row.name);
  for (const name of Object.keys(entries)) {
    expect(names.filter(n => n === name), name).toHaveLength(1);
  }
  expect(rows).toContainEqual({name:"Vínculo Curto", kind:"merit", dots_min:2, dots_max:2});
  expect(rows).toContainEqual({name:"Aliados", kind:"background", dots_min:2, dots_max:6});
});

it("aplica os requisitos do guia com o catálogo real e os bônus de predação", async () => {
  const { rows } = await db.query<Parameters<typeof advantageIssues>[0][number]>(
    "select id,name,kind,dots_min,dots_max,lineage_restriction from reference_advantages"
  );
  const pick = (name: string, dots: number) => ({
    refId: rows.find(row => row.name === name)!.id, dots, customLabel: name === "Fama" ? "Músicos" : null,
  });
  const context = {
    lineage: "clan", clan: "brujah", ancilla: false, lifeBoon: false,
    skills: {}, disciplines: {}, bonus: { merits: {}, flaws: {} },
  };
  const caitiff = { ...context, lineage: "caitiff", clan: null };
  const custom = { refId: null, dots: 1, customLabel: "  STATUS (Camarilla)" };
  expect(advantageIssues(rows, [custom], [], caitiff).join()).toContain("Status");
  expect(advantageIssues(rows, [pick("Status",1)], [], caitiff).join()).toContain("Status");
  expect(advantageIssues(rows, [], [], {...caitiff, bonus:{merits:{Status:1}, flaws:{}}}).join()).toContain("Status");
  expect(advantageIssues(rows, [pick("Status",1)], [], context)).toEqual([]);
  expect(advantageIssues(rows, [], [pick("Suspeito",1)], caitiff).join()).toContain("linhagem");
  expect(matchesAdvantage("Identidade Falsa", "mascara")).toBe(true);
  expect(matchesAdvantage("Laboratório", "refugio")).toBe(true);
  const masks = [pick("Identidade Falsa", 1), pick("Zerado", 1)];
  for (const name of ["Aliados", "Inimigos", "Fama", "Suspeito", "Exclusão de Presa"]) {
    const ref = rows.find(row => row.name === name)!;
    const check = (customLabel: string) => {
      const items = [{ ...pick(name, ref.dots_min), customLabel }];
      return ref.kind === "flaw" ? advantageIssues(rows, [], items, context) : advantageIssues(rows, items, [], context);
    };
    expect(check("   ").join()).toContain(name);
    expect(check(name).join()).toContain(name);
    expect(check("Camarilla")).toEqual([]);
  }
  for (const [name, extra] of [["Recursos",2],["Fama",1],["Rebanho",2],["Lacaios",1],["Refúgio",2],["Influência",1]] as const) {
    const max = rows.find(row => row.name === name)!.dots_max;
    const ctx = {...context, bonus:{merits:{[name]:extra}, flaws:{}}};
    expect(advantageIssues(rows, [pick(name,max-extra)], [], ctx)).toEqual([]);
    expect(advantageIssues(rows, [pick(name,max-extra+1)], [], ctx).join()).toContain("limite");
  }
  expect(advantageIssues(rows, [pick("Gula de Ferro",3)], [], {
    ...context, bonus:{merits:{"Esôfago de Ferro":3}, flaws:{}},
  }).join()).toContain("limite");
  expect(advantageIssues(rows, [pick("Deslumbrante",4)], [], {
    ...context, bonus:{merits:{"Visual Belo":2}, flaws:{}},
  }).join()).toContain("aparência");
  expect(advantageIssues(rows, [], [pick("Inimigos",1)], {
    ...context, bonus:{merits:{}, flaws:{Inimigo:2}},
  }).join()).toContain("limite");
  expect(advantageIssues(rows, masks, [], context)).toEqual(["Zerado exige Máscara 2."]);
  expect(advantageIssues(rows, [...masks, pick("Identidade Falsa", 2)], [], context)).toEqual([]);
  const haven = [pick("Refúgio", 1), pick("Laboratório", 1)];
  expect(advantageIssues(rows, haven, [], context)).toEqual(["Laboratório exige Refúgio 2 ou 3."]);
  expect(advantageIssues(rows, haven, [], {
    ...context, bonus: { merits: { "Refúgio": 1 }, flaws: {} },
  })).toEqual([]);
  const thin = { ...context, lineage: "thin_blood" };
  const merits = [pick("Alimentação Rápida", 0)];
  expect(advantageIssues(rows, merits, [], thin)).toHaveLength(1);
  expect(advantageIssues(rows, merits, [pick("Mordida Descuidada", 0)], thin)).toEqual([]);
});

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
    expect(JSON.stringify(payload)).toContain("Resumo escolhido");
    expect(JSON.stringify(await sql("select * from character_details")).includes("SEGREDO-7492")).toBe(viewer<=2);
    if (viewer>2) {
      await expect(sql(`select export_character_json('${id}')`)).rejects.toThrow();
      await expect(sql(`select build_character_snapshot('${id}')`)).rejects.toThrow();
    }
  }
  await db.exec("reset role; set request.viewer='00000000-0000-0000-0000-000000000000'; set role anon;");
  expect(await sql("select public_story from public_characters")).toEqual([{public_story:"Resumo escolhido"}]);
  await expect(sql(`select export_character_json('${id}')`)).rejects.toThrow();
  await login(1);
  const history = () => sql(`select sheet_history_page('${id}') as events`);
  const toggle = (open: boolean) => sql(`select set_sheet_editing('${id}',(select version from characters where id='${id}'),${open},'Resumo')`);
  for (const viewer of [1,2,3,4]) {
    await login(viewer);
    await expect(history()).rejects.toThrow();
    await expect(toggle(true)).rejects.toThrow();
  }
  await login(1);
  await expect(sql(`select update_character_profile('${id}',(select version from characters where id='${id}'),'X','')`)).rejects.toThrow();
  await db.exec(`reset role; update chronicle_memberships set role='admin' where user_id='${person(2)}'`);
  await login(2);
  await toggle(true);
  await login(1);
  await sql(`select update_character_profile('${id}',(select version from characters where id='${id}'),'Desempregado','')`);
  await login(2);
  await toggle(false);
  expect((await history())[0]).toMatchObject({ events: expect.arrayContaining([
    expect.objectContaining({actor:owner,changes:expect.objectContaining({public_story:["Resumo escolhido",null]})}),
    expect.objectContaining({reason:"Resumo"}),
  ]) });
  await login(1);
  await expect(sql(`select save_sheet_story('${id}',(select version from characters where id='${id}'))`)).rejects.toThrow();
  await login(3);
  expect(await sql("select public_story,occupation from public_characters")).toEqual([{ public_story:null, occupation:"Desempregado" }]);
});

it("devolver uma ficha abre a edição só por decisão administrativa e bloqueá-la restaura a avaliação", async () => {
  await db.exec("reset role; set vermillion.via_rpc='on'; update characters set status='submitted'; set vermillion.via_rpc='off'");
  await login(1);
  await expect(sql(`select request_character_changes('${id}','Nascimento')`)).rejects.toThrow();
  await login(2);
  await sql(`select request_character_changes('${id}','Nascimento')`);
  await login(1);
  for (const generation of [0, 13, 16]) {
    await expect(sql(`select save_sheet_story('${id}',(select version from characters),${generation}::smallint)`))
      .rejects.toThrow(/character_details_generation_check/);
  }
  await sql(`select save_sheet_story('${id}',(select version from characters),12::smallint,'Melancólica','Marca')`);
  await login(2);
  await sql(`select set_sheet_editing('${id}',(select version from characters),false,'')`);
  expect(await sql("select status,edit_window from characters")).toEqual([{status:'submitted',edit_window:null}]);
  const events = await sql(`select sheet_history_page('${id}') as events`);
  expect(events[0]).toMatchObject({events:expect.arrayContaining([
    expect.objectContaining({reason:"Nascimento"}),
    expect.objectContaining({actor:owner, changes:expect.objectContaining({generation:[null,12]})}),
  ])});
});

it("bloqueia Status e Suspeito avulsos, inclusive ao trocar a linhagem", async () => {
  await login(3);
  const id = (await db.query<{id:string}>("select (create_character_draft(id,'Sem clã')).id from chronicles where slug='vermillion'")).rows[0].id;
  const save = (label:string, version:number, flaw=false) => {
    const row = [{ kind:"background", custom_label:label, dots:1, source:"base_budget" }];
    return db.query("select save_character_advantages($1,$2,$3,$4)", [
      id, version, JSON.stringify(flaw ? [] : row), JSON.stringify(flaw ? row : []),
    ]);
  };
  await save("Status da Camarilla",1);
  await expect(sql(`select save_character_lineage('${id}',2,'caitiff')`)).rejects.toThrow(/sem Status/);
  await save("Recursos",2);
  await sql(`select save_character_lineage('${id}',3,'caitiff',p_public_clan_id=>'brujah')`);
  await expect(save("  STATUS (Corte)",4)).rejects.toThrow(/sem Status/);
  await expect(save("Suspeito",4,true)).rejects.toThrow(/Suspeito/);
  expect(await sql("select custom_label from character_advantages")).toEqual([{custom_label:"Recursos"}]);
});
