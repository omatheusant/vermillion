import { NightPage, CharacterPicker, Unavailable } from "@/components/vermillion/night-shell";
import { myCharacter, queryNight } from "@/lib/night-server";
import { npcImageUrl } from "@/lib/npc-groups";
import { getCharacterPortraitSignedUrls } from "@/lib/portrait";
import type { Bonds } from "@/lib/night";
import { Relationships } from "./relationships";

export default async function Page({ searchParams }: { searchParams: Promise<{ pc?: string }> }) {
  const { characters, current, supabase } = await myCharacter((await searchParams).pc);
  const data = current ? await queryNight<Bonds>("bonds", "list", { pc: current.id }) : null;
  if (data) {
    const photos = await getCharacterPortraitSignedUrls(
      supabase,
      data.players.map((p) => p.id),
    );
    data.players.forEach((p) => (p.photo = photos.get(p.id) ?? null));
    data.npcs.forEach((n) => (n.photo = npcImageUrl(n.path)));
  }
  return (
    <NightPage title="Vínculos">
      <CharacterPicker characters={characters} current={current} />
      {current && (data ? <Relationships key={current.id} data={data} pc={current.id} /> : <Unavailable />)}
    </NightPage>
  );
}
