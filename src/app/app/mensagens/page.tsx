import { NightPage, CharacterPicker } from "@/components/vermillion/night-shell";
import { myCharacter } from "@/lib/night-server";
import { Mailbox } from "./mailbox";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ pc?: string; thread?: string; folder?: string }>;
}) {
  const { pc, thread, folder } = await searchParams;
  const { current, characters } = await myCharacter(pc);
  return (
    <NightPage title="Mensagens">
      <CharacterPicker characters={characters} current={current} />
      {current && <Mailbox pc={current.id} thread={thread} folder={folder} />}
    </NightPage>
  );
}
