import { AltarAtmosphere } from "@/components/vermillion/altar-atmosphere";
import "./bonds.css";
import { NightPage, CharacterPicker, Unavailable } from "@/components/vermillion/night-shell";
import { myCharacter, queryNight } from "@/lib/night-server";
import { npcImageUrl } from "@/lib/npc-groups";
import { getCharacterPortraitSignedUrls } from "@/lib/portrait";
import type { Bonds } from "@/lib/night";
import { Relationships, type NpcOption } from "./relationships";

export default async function Page({ searchParams }: { searchParams: Promise<{ pc?: string }> }) {
  const { characters, current, supabase } = await myCharacter((await searchParams).pc);
  const data = current ? await queryNight<Bonds>("bonds", "list", { pc: current.id }) : null;
  let npcs: NpcOption[] = [];
  if (data) {
    const [photos, publicNpcs] = await Promise.all([
      getCharacterPortraitSignedUrls(
        supabase,
        data.players.map((p) => p.id),
      ),
      supabase
        .from("npcs")
        .select("id, name, role, portrait_path, vampire_portrait_path")
        .eq("status", "published")
        .order("name"),
    ]);
    // Only the active character's authorized bonds supply scores, including zero.
    const scores = new Map(data.npcs.map((n) => [n.id, n.score]));
    npcs = publicNpcs.data?.map((n) => ({
      id: n.id,
      name: n.name,
      role: n.role,
      photo: npcImageUrl(n.portrait_path ?? n.vampire_portrait_path),
      score: scores.get(n.id) ?? null,
    })) ?? data.npcs.map((n) => ({ ...n, photo: npcImageUrl(n.path), role: null }));
    data.players.forEach((p) => (p.photo = photos.get(p.id) ?? null));
  }
  return (
    <NightPage title="Vínculos">
      <div className="bonds">
        <AltarAtmosphere />
        <CharacterPicker characters={characters} current={current} />
        {current &&
          (data ? <Relationships key={current.id} data={{ players: data.players, npcs }} pc={current.id} /> : <Unavailable />)}
      </div>
    </NightPage>
  );
}
