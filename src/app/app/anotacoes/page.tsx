import type { Visibility } from "./visibility";
import { readHandwriting } from "./handwriting";
import { NightPage, CharacterPicker, Unavailable } from "@/components/vermillion/night-shell";
import { AltarAtmosphere } from "@/components/vermillion/altar-atmosphere";
import { myCharacter, queryNight } from "@/lib/night-server";
import { getRequestUser } from "@/lib/supabase/server";
import type { Entry } from "@/lib/night";
import { Journal } from "./journal";
import type { Category } from "./categories";
import "./diary.css";

export default async function Page({ searchParams }: { searchParams: Promise<{ pc?: string }> }) {
  const { current, characters, supabase } = await myCharacter((await searchParams).pc);
  const user = await getRequestUser();
  if (!user) return <Unavailable />;
  const [entries, groups, profile, visibility] = current
    ? await Promise.all([
        queryNight<Entry[]>("journal", "list", { pc: current.id }),
        supabase.rpc("vm_journal_categories", { op: "list", p: { pc: current.id } }),
        supabase.from("profiles").select("preferences").eq("id", user.id).single(),
        supabase.rpc("vm_journal_visibility", { op: "status", p: { pc: current.id } }),
      ])
    : [null, null, null, null];
  return (
    <NightPage title="Anotações pessoais">
      <div className="diary">
        <AltarAtmosphere />
        {characters.length !== 1 && <CharacterPicker characters={characters} current={current} />}
        {current &&
          (entries ? (
            <Journal
              key={current.id}
              pc={current.id}
              initial={entries}
              visibility={Array.isArray(visibility?.data) ? null : (visibility?.data as Visibility | null)}
              handwriting={readHandwriting(profile?.data?.preferences, current.id)}
              categories={groups?.data as Category[] | null}
            />
          ) : (
            <Unavailable />
          ))}
      </div>
    </NightPage>
  );
}
