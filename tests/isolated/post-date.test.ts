import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("ordena pela data narrativa, preserva a criação e exige o perfil autor", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create table social_posts (
        id uuid primary key default gen_random_uuid(), chronicle_id uuid, profile_id uuid not null,
        created_at timestamptz not null default now()
      );
      create function dg_actor() returns uuid language sql as $$
        select current_setting('test.actor')::uuid
      $$;
      create function create_social_post(uuid,text,jsonb,uuid[],uuid,text) returns uuid language sql as $$
        insert into social_posts(profile_id) values ($1) returning id
      $$;
      grant select,insert on social_posts to authenticated;
    `);
    await db.exec(readFileSync("supabase/migrations/20261221000001_darkgram_post_date.sql","utf8"));
    await db.exec(`
      set role authenticated;
      set test.actor = '00000000-0000-4000-8000-000000000001';
      select create_dated_social_post(dg_actor(),'','[]','2021-02-03 17:30-03');
      insert into social_posts(profile_id) values (dg_actor());
    `);
    const posts = async () => (await db.query<{id:string;feed_at:Date;created_at:Date}>(
      "select * from social_posts order by feed_at desc,id desc"
    )).rows;
    const [normal, dated] = await posts();
    expect(normal.created_at).toEqual(normal.feed_at);
    expect(dated.feed_at.toISOString()).toBe("2021-02-03T20:30:00.000Z");
    await db.exec("update social_posts set post_date='2022-01-01 UTC'");
    const tied = await posts();
    expect(tied.map(p => p.id)).toEqual([normal.id, dated.id].sort().reverse());
    expect(tied.find(p => p.id === dated.id)?.created_at).toEqual(dated.created_at);
    await db.exec("set test.actor = '00000000-0000-4000-8000-000000000002'");
    await expect(db.exec("update social_posts set post_date=now()")).rejects.toThrow(/perfil autor/);
  } finally {
    await db.close();
  }
});
