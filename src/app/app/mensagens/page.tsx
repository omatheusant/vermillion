import { Cinzel } from "next/font/google";
import { NightPage, CharacterPicker } from "@/components/vermillion/night-shell";
import { myCharacter } from "@/lib/night-server";
import { AltarAtmosphere } from "@/components/vermillion/altar-atmosphere";
import { Central, type Params } from "./central";
const title = Cinzel({ subsets: ["latin"], variable: "--comm-title" });
export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const { current, characters } = await myCharacter(params.pc);
  return (
    <NightPage title="Comunicações">
      <div className={"com-studio " + title.variable}>
        <AltarAtmosphere />
        {characters.length !== 1 && <CharacterPicker current={current} characters={characters} />}
        {current && <Central params={params} pc={current.id} />}
      </div>
    </NightPage>
  );
}
