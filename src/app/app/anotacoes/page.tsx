import { NightPage, CharacterPicker, Unavailable } from "@/components/vermillion/night-shell";
import { myCharacter, queryNight } from "@/lib/night-server";
import type { Entry } from "@/lib/night";
import { Journal } from "./journal";

export default async function Page({ searchParams }: { searchParams: Promise<{ pc?: string }> }) {
  const { current, characters } = await myCharacter((await searchParams).pc);
  const entries = current ? await queryNight<Entry[]>("journal", "list", { pc: current.id }) : null;
  return (
    <NightPage title="Anotações pessoais">
      <CharacterPicker characters={characters} current={current} />
      {current &&
        (entries ? <Journal key={current.id} pc={current.id} initial={entries} /> : <Unavailable />)}
    </NightPage>
  );
}
