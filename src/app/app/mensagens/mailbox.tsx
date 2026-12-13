import { queryNight, myCharacter } from "@/lib/night-server";
import { requireCouncilStaff } from "@/lib/council";
import { Unavailable } from "@/components/vermillion/night-shell";
import { npcImageUrl } from "@/lib/npc-groups";
import { getCharacterPortraitSignedUrls } from "@/lib/portrait";
import type { Directory, Thread, Letter, Operators, Fields } from "@/lib/night";
import { Inbox } from "./inbox";

export async function Mailbox({ pc, thread }: { pc?: string; thread?: string }) {
  const staff = pc ? null : await requireCouncilStaff();
  const { supabase } = staff ?? (await myCharacter(pc));
  const scope: Fields = pc ? { pc, team: false } : { team: true };
  const [directory, rows, operators] = await Promise.all([
    queryNight<Directory>("mail", "directory", scope),
    queryNight<Thread[]>("mail", "inbox", scope),
    staff?.role === "admin" ? queryNight<Operators>("mail", "operators", scope) : null,
  ]);
  if (!directory || !rows) return <Unavailable />;
  const room = rows.find((t) => t.id === thread);
  const [letters, photos] = await Promise.all([
    room ? queryNight<Letter[]>("mail", "history", { ...scope, thread: room.id }) : [],
    getCharacterPortraitSignedUrls(
      supabase,
      Array.from(new Set(rows.flatMap((t) => (t.player ? [t.player] : [])))),
    ),
  ]);
  if (!letters) return <Unavailable />;
  rows.forEach((t) => (t.photo = t.player ? (photos.get(t.player) ?? null) : npcImageUrl(t.path)));
  directory.npcs.forEach((n) => (n.photo = npcImageUrl(n.path)));
  return (
    <Inbox
      key={pc ?? "staff"}
      rows={rows}
      directory={directory}
      pc={pc}
      selected={room?.id}
      letters={letters}
      operators={operators}
    />
  );
}
