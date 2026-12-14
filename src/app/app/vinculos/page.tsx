import { AltarAtmosphere } from "@/components/vermillion/altar-atmosphere";
import "./bonds.css";
import { NightPage, CharacterPicker, Unavailable } from "@/components/vermillion/night-shell";
import { myCharacter, queryNight } from "@/lib/night-server";
import { npcImageUrl } from "@/lib/npc-groups";
import { getCharacterPortraitSignedUrls } from "@/lib/portrait";
import type { Bonds } from "@/lib/night";
import { Relationships } from "./relationships";

export default async function Page({ searchParams }: { searchParams: Promise<{ pc?: string }> }) {
  const { characters, current, supabase } = await myCharacter((await searchParams).pc);
  const data = current ? await queryNight<Bonds>("bonds", "list", { pc: current.id }) : null;
  const roles: Record<string, string | null> = {};
  if (data) {
    const [photos, publicNpcs] = await Promise.all([
      getCharacterPortraitSignedUrls(
        supabase,
        data.players.map((p) => p.id),
      ),
      data.npcs.length
        ? supabase
            .from("npcs")
            .select("id, role")
            .eq("status", "published")
            .in(
              "id",
              data.npcs.map((n) => n.id),
            )
        : null,
    ]);
    for (const npc of publicNpcs?.data ?? []) roles[npc.id] = npc.role;
    data.players.forEach((p) => (p.photo = photos.get(p.id) ?? null));
    data.npcs.forEach((n) => (n.photo = npcImageUrl(n.path)));
  }
  return (
    <NightPage title="Vínculos">
      <div className="bonds">
        <AltarAtmosphere />
        <CharacterPicker characters={characters} current={current} />
        {current &&
          (data ? <Relationships key={current.id} data={data} pc={current.id} roles={roles} /> : <Unavailable />)}
      </div>
    </NightPage>
  );
}
