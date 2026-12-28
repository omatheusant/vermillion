import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { spotifyTrackId, spotifyTrackUrl, trackPattern } from "../../src/lib/darkgram-spotify";

const id = "Ab12Cd34Ef56Gh78Ij90Kl";
const link = spotifyTrackUrl(id);

it("extrai somente o identificador da faixa, inclusive em links compartilhados", () => {
  for (const url of [link, ` ${link}?si=example `, `${link}/#t=1`, link.replace("/track/", "/intl-pt/track/"), link.replace("/track/", "/embed/track/")]) {
    expect(spotifyTrackId(url)).toBe(id);
  }
  expect(trackPattern.test(id)).toBe(true);
});

it("rejeita origens, mídias e identificadores inválidos", () => {
  for (const url of ["", link.slice(0,-1), link + "0", link + "/x", link.replace(".com/", ".com.fake/"),
    link.replace("https:", "http:"), link.replace("track", "playlist"), link.replace("track", "album"), "javascript:alert(1)"]) {
    expect(spotifyTrackId(url)).toBeNull();
  }
});

it("preserva o perfil existente, permite trocar e remover, e rejeita URLs no banco", async () => {
  const db = new PGlite();
  try {
    await db.exec("create role authenticated; create table social_profiles(id int); insert into social_profiles values (1); grant select on social_profiles to authenticated");
    await db.exec(readFileSync("supabase/migrations/20261225000002_darkgram_spotify.sql", "utf8"));
    await db.exec("set role authenticated");
    const read = async () => (await db.query("select spotify_track_id from social_profiles")).rows;
    expect(await read()).toEqual([{ spotify_track_id: null }]);
    for (const track of [id, id.toLowerCase(), null]) {
      await db.query("update social_profiles set spotify_track_id=$1", [track]);
      expect(await read()).toEqual([{ spotify_track_id: track }]);
    }
    await expect(db.query("update social_profiles set spotify_track_id=$1", [link])).rejects.toThrow(/check constraint/);
    await expect(db.exec("update social_profiles set id=2")).rejects.toThrow(/permission denied/);
  } finally {
    await db.close();
  }
});
