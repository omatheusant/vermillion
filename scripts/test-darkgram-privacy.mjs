// Testa as migrations do Darkgram em PostgreSQL isolado, sem chamar o Supabase.
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
(async () => {
  const db = new PGlite();
  const q = async (sql) => {
    try {
      return await db.exec(sql);
    } catch (e) {
      console.error(sql.slice(Math.max(0, Number(e.position || 0) - 85), Number(e.position || 0) + 110), e.message, e.where);
      throw e;
    }
  };
  await q(`create role anon; create role service_role; create role authenticated;
create schema auth; create schema storage;
create function auth.uid() returns uuid language sql as $$ select current_setting('app.person')::uuid $$;
create function is_chronicle_staff(uuid) returns boolean language sql as $$ select false $$;
create function set_updated_at() returns trigger language plpgsql as $$begin return new;end$$;
create table characters(id uuid primary key,owner_id uuid,status text,chronicle_id uuid);
create table chronicles(id uuid primary key);
create table profiles(id uuid primary key);
create table npcs(id uuid primary key,chronicle_id uuid);
create table chronicle_memberships(user_id uuid,chronicle_id uuid);
create table discord_bot_settings(id boolean);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
alter table storage.objects enable row level security;
create function storage.foldername(text) returns text[] language sql as $$ select string_to_array($1,'/') $$;
create table storage.buckets(id text primary key,name text,public boolean);
grant usage on schema auth,storage to authenticated;
grant select on all tables in schema storage to authenticated;
`);
  let privacy;
  for (const file of fs
    .readdirSync("supabase/migrations")
    .sort()
    .filter((f) => /darkgram(\.sql|_phase2|_phase3|_npc_extras|_photo_tags|_notification_kinds|_privacy)/.test(f))) {
    if (file.includes("_privacy")) {
      privacy = fs.readFileSync("supabase/migrations/" + file, "utf8");
      continue;
    }
    await q(fs.readFileSync("supabase/migrations/" + file, "utf8"));
  }
  const uid = (i) => "00000000-0000-4000-8000-00000000000" + i,
    c = uid(8);
  await q("insert into chronicles values('" + c + "')");
  for (let i of [1, 2, 3])
    await q(`insert into characters values('${uid(i)}','${uid(i === 3 ? 2 : i)}','approved','${c}');
insert into chronicle_memberships values('${uid(i)}','${c}');
insert into social_profiles(id,character_id,chronicle_id,handle,display_name) values('${uid(i)}','${uid(i)}','${c}','test${i}','QA');`);
  const actor = (id, user = id === 3 ? 2 : id) =>
    q(`set role authenticated;set app.person='${uid(user)}';set request.headers='{"x-darkgram-profile":"${uid(id)}"}'`);
  const change = (op, target = 1) => q(`select dg_change('${op}','${uid(target)}','{${uid(target)}}')`);
  const count = async (t, n) => assert.equal((await db.query("select * from " + t)).rows.length, n, t);
  await actor(1);
  await q("reset role; grant select,insert,update,delete on all tables in schema public to authenticated");
  await actor(1);
  await q(`select create_social_post('${uid(1)}','original','[{"path":"${uid(1)}/old.webp","width":600,"height":400}]','{}')`);
  await q("reset role");
  await q(privacy);
  await actor(2);
  await count("social_posts where caption='original'", 1);
  await count("social_post_media where storage_path like '%/old.webp'", 1);
  await actor(1);
  await assert.rejects(db.query(`select create_social_post('${uid(1)}','sem validação','[{"path":"${uid(1)}/other.webp","width":600,"height":400}]','{}')`), /Upload não validado/);
  await change("private");
  await actor(2);
  await change("follow");
  await change("follow");
  await count("social_requests", 1);
  await change("cancel");
  await count("social_requests", 0);
  await change("follow");
  await actor(1);
  await count("social_notifications", 1);
  await change("reject", 2);
  await count("social_follows", 0);
  await actor(2);
  await change("follow");
  await actor(1);
  await change("accept", 2);
  await change("friends", 2);
  await count("social_follows", 1);
  for (const kind of ["story-a.webp", "story-b.mp4", "a.webm"]) {
    const path = uid(1) + "/" + kind,
      isStory = kind.startsWith("story");
    await q(
      `reset role;insert into storage.objects(bucket_id,name) values('social','${path}');insert into social_upload_checks(path,object_id,purpose) select name,id,'${isStory ? "story" : "post"}' from storage.objects where name='${path}';set role authenticated;`,
    );
    if (isStory)
      await q(
        `insert into social_stories(chronicle_id,profile_id,storage_path,close_only) values('${c}','${uid(1)}','${path}',${kind.includes("mp4")})`,
      );
    else await q(`select create_social_post('${uid(1)}','test','[{"path":"${path}","width":600,"height":400}]','{}')`);
  }
  await actor(2);
  await count("social_notifications where kind='accepted'", 1);
  await count("social_stories", 2);
  await count("social_post_media", 2);
  await count("social_stories where expires_at - created_at = interval '24 hours'", 2);
  await count("social_close_friends", 0);
  await count("storage.objects", 0);
  await q(
    `insert into social_story_views(story_id,viewer_profile_id,chronicle_id) select id,'${uid(2)}','${c}' from social_stories limit 1`,
  );
  await count("social_story_views", 1);
  await actor(3);
  await count("social_stories", 0);
  await count("social_posts", 0);
  await count("social_post_media", 0);
  await actor(1, 2);
  await count("social_stories", 0);
  await actor(1);
  await change("friends", 3);
  await actor(2);
  await count("social_stories", 1);
  await actor(1);
  await change("friends", 2);
  await change("remove", 2);
  await count("social_close_friends", 0);
  await actor(2);
  await count("social_stories", 0);
  await change("follow");
  await actor(1);
  await change("public");
  await count("social_follows", 1);
  await actor(3);
  await count("social_stories", 1);
  await change("follow");
  await count("social_follows", 2);
  await actor(1);
  await change("private");
  await count("social_follows", 2);
  await q("reset role;update social_stories set expires_at=now()-interval '1 minute';set role authenticated");
  await count("social_stories", 0);
  console.log("PASS RLS and social actions");
  await db.close();
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
