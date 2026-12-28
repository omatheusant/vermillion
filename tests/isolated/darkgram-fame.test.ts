import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("sincroniza a audiência com a ficha e sorteia curtidas uma única vez por post", async () => {
  const db = new PGlite();
  const migration = (file: string) => db.exec(readFileSync("supabase/migrations/" + file + ".sql", "utf8"));
  const pc = "'00000000-0000-4000-8000-000000000001'";
  const value = async (sql: string) => (await db.query<{n:number}>(sql)).rows[0].n;
  const audience = () => value("select extra_followers n from social_profiles where character_id is not null");
  try {
    await db.exec(`
      create schema vm_private;
      create function is_chronicle_staff(uuid) returns boolean language sql as $$select false$$;
      create table characters(id uuid primary key, lineage text);
      create table character_details(character_id uuid, creation_choices jsonb);
      create table character_advantages(character_id uuid, ref_id uuid, custom_label text, dots smallint, source text);
      create table reference_advantages(id uuid, name text);
      create table social_profiles(id uuid primary key, character_id uuid, chronicle_id uuid, npc_id uuid);
      create table social_posts(id serial, profile_id uuid, chronicle_id uuid, caption text);
      create table social_follows(followed_id uuid);
      insert into characters values (${pc},'clan');
      insert into reference_advantages values (${pc},'Fama');
      insert into social_profiles(id,character_id) values (${pc},${pc});
      insert into social_follows select ${pc}::uuid from generate_series(1,10);
      insert into social_posts(profile_id) values (${pc});
    `);
    await migration("20261213000004_darkgram_npc_extras");
    await db.exec(`
      alter table social_profiles rename constraint chk_social_profile_extras_npc to chk_social_profile_extras_staff;
      insert into social_profiles(id,npc_id) values (gen_random_uuid(),gen_random_uuid());
      insert into social_posts(profile_id) select id from social_profiles where npc_id is not null;
    `);
    await migration("20261225000001_darkgram_fame");
    expect(await audience()).toBe(150);
    const first = await value("select extra_likes n from social_posts where id=1");
    expect(first).toBeGreaterThanOrEqual(96);
    expect(first).toBeLessThanOrEqual(120);
    expect(await value("select extra_likes n from social_posts where id=2")).toBe(0);
    await db.exec(`insert into character_advantages values (${pc},${pc},'Música',1,'base_budget')`);
    expect(await audience()).toBe(2000);
    await db.exec(`insert into character_advantages values (${pc},null,'Fama',1,'xp')`);
    for (const [dots, expected] of [[1,10000],[2,100000],[3,500000],[4,1000000],[5,1000000]]) {
      await db.exec("update character_advantages set dots=" + dots + " where source='xp'");
      expect(await audience()).toBe(expected);
    }
    await db.exec(`insert into social_posts(profile_id) values (${pc}); update social_posts set caption='edit';`);
    const last = await value("select extra_likes n from social_posts where id=3");
    expect(last).toBeGreaterThanOrEqual(600006);
    expect(last).toBeLessThanOrEqual(750008);
    await db.exec(`
      delete from character_advantages;
      insert into character_advantages values (${pc},null,'Fama',3,'predator_type');
    `);
    expect(await audience()).toBe(100000);
    await db.exec(`insert into character_details values (${pc},'{"hunt":{"type":"scene_queen"}}')`);
    expect(await audience()).toBe(2000);
    await db.exec(`update character_details set creation_choices='{"hunt":{"type":"osiris","answers":{"fame":"2"}}}'`);
    expect(await audience()).toBe(10000);
    await db.exec("update characters set lineage='thin_blood'; update social_profiles set extra_followers=999 where character_id is not null");
    expect(await audience()).toBe(150);
    expect(await value("select extra_likes n from social_posts where id=1")).toBe(first);
    await expect(db.exec("update social_posts set extra_likes=1 where id=1")).rejects.toThrow(/narradores/);
    await expect(db.exec("update social_profiles set extra_followers=1 where npc_id is not null")).rejects.toThrow(/narradores/);
    await db.exec(`delete from social_profiles where character_id is not null;
      insert into social_profiles(id,character_id,extra_followers) values (${pc},${pc},777)`);
    expect(await audience()).toBe(150);
  } finally {
    await db.close();
  }
});
