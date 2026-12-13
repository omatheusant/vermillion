import { mailPreview } from "@/lib/night-preview";
import { queryNight, myCharacter } from "@/lib/night-server";
import { requireCouncilStaff } from "@/lib/council";
import { Unavailable } from "@/components/vermillion/night-shell";
import { npcImageUrl } from "@/lib/npc-groups";
import { getCharacterPortraitSignedUrls } from "@/lib/portrait";
import type { Directory, Thread, Letter, Operators, Fields } from "@/lib/night";
import { Inbox } from "./inbox";

export async function Mailbox({
  pc,
  thread,
  folder = "all",
}: {
  pc?: string;
  thread?: string;
  folder?: string;
}) {
  const staff = pc ? null : await requireCouncilStaff();
  const { supabase } = staff ?? (await myCharacter(pc));
  const scope: Fields = pc ? { pc, team: false } : { team: true };
  const [directory, rows, operators] = await Promise.all([
    queryNight<Directory>("mail", "directory", scope),
    queryNight<Thread[]>("mail", "inbox", scope),
    staff?.role === "admin" ? queryNight<Operators>("mail", "operators", scope) : null,
  ]);
  if (!directory || !rows) return <Unavailable />;
  const previews = pc ? mailPreview(rows.length) : [];
  const preview = previews.find((item) => item.row.id === thread);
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
  // A API atual só identifica a direção no histórico autorizado. Consulte-o apenas
  // nas pastas direcionais, com concorrência limitada e sem enviar outros textos ao cliente.
  const visible = [...rows, ...previews.map((item) => item.row)];
  const filtered: Thread[] = [];
  if (folder === "sent" || folder === "received") {
    const active = visible.filter((row) => !row.archived);
    for (let i = 0; i < active.length; i += 4) {
      const batch = active.slice(i, i + 4);
      const histories = await Promise.all(
        batch.map((row) =>
          row.id === room?.id
            ? letters
            : (previews.find((item) => item.row.id === row.id)?.letters ??
              queryNight<Letter[]>("mail", "history", { ...scope, thread: row.id })),
        ),
      );
      if (histories.some((h) => !h)) return <Unavailable />;
      filtered.push(...batch.filter((_, idx) => histories[idx]?.some((l) => l.mine === (folder === "sent"))));
    }
  } else {
    filtered.push(
      ...visible.filter((row) =>
        folder === "archived" ? row.archived : folder === "unread" ? row.unread > 0 : !row.archived,
      ),
    );
  }
  return (
    <Inbox
      key={pc ?? "staff"}
      rows={filtered}
      folder={folder}
      unreadTotal={rows.reduce((sum, r) => sum + r.unread, 0)}
      room={room ?? preview?.row}
      composing={thread === "new"}
      directory={directory}
      pc={pc}
      letters={preview?.letters ?? letters}
      operators={operators}
    />
  );
}
