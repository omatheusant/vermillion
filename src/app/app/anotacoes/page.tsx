import { Caveat, Great_Vibes } from "next/font/google";
import { NightPage, CharacterPicker, Unavailable } from "@/components/vermillion/night-shell";
import { AltarAtmosphere } from "@/components/vermillion/altar-atmosphere";
import { myCharacter, queryNight } from "@/lib/night-server";
import type { Entry } from "@/lib/night";
import { Journal } from "./journal";
import type { Category } from "./categories";
import "./diary.css";

const ink = Caveat({ subsets: ["latin"], variable: "--diary-ink" });
const script = Great_Vibes({ weight: "400", subsets: ["latin"], variable: "--diary-title" });

export default async function Page({ searchParams }: { searchParams: Promise<{ pc?: string }> }) {
  const { current, characters, supabase } = await myCharacter((await searchParams).pc);
  const [entries, groups] = current
    ? await Promise.all([
        queryNight<Entry[]>("journal", "list", { pc: current.id }),
        supabase.rpc("vm_journal_categories", { op: "list", p: { pc: current.id } }),
      ])
    : [null, null];
  return (
    <NightPage title="Anotações pessoais">
      <div className={"diary " + ink.variable + " " + script.variable}>
        <AltarAtmosphere />
        {characters.length !== 1 && <CharacterPicker characters={characters} current={current} />}
        {current &&
          (entries ? (
            <Journal
              key={current.id}
              pc={current.id}
              initial={entries}
              categories={groups?.data as Category[] | null}
            />
          ) : (
            <Unavailable />
          ))}
      </div>
    </NightPage>
  );
}
