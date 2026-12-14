import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/characters";
import { getCharacterPortraitSignedUrls } from "@/lib/portrait";
import { npcImageUrl } from "@/lib/npc-groups";
import { queryNight } from "@/lib/night-server";
import type { Directory, Operators, Person } from "@/lib/night";
import { Mailbox } from "./mailbox";
import { Delegation } from "./inbox";
import { Hub } from "./hub";
import type { Snapshot, Contact } from "./types";
import "./communications.css";

export type Params = { pc?: string; thread?: string; folder?: string; speaker?: string; channel?: string };
export async function Central({ params, pc, admin = false }: { params: Params; pc?: string; admin?: boolean }) {
  const team = !pc;
  const { supabase, user } = await requireUser();
  const actors = team
    ? ((await supabase.rpc("vm_communications", { op: "identities", p: {} })).data as
        (Person & { count: number })[] | null)
    : null;
  const actor = pc ? "p:" + pc : (params.speaker ?? actors?.find((a) => a.id.startsWith("s:"))?.id);
  if (team && actors && !actors.some((a) => a.id === actor)) notFound();
  const back = pc ? "?pc=" + pc : "?channel=email";
  const legacy = params.thread || params.folder;
  if (legacy)
    return (
      <div className="stack">
        <Link href={back}>← Comunicações</Link>
        <Mailbox pc={pc} thread={params.thread} folder={params.folder} />
      </div>
    );
  const [list, directory, previous] = await Promise.all([
    supabase.rpc("vm_communications", { op: "list", p: { actor } }),
    supabase.rpc("vm_communications", { op: "directory", p: { actor } }),
    queryNight<number>("mail", "unread", pc ? { pc } : { team: true }),
  ]);
  if (!actor || list.error || directory.error)
    return (
      <div className="stack">
        <p role="status">A nova Central está indisponível. A caixa anterior continua acessível abaixo.</p>
        <Mailbox pc={pc} />
      </div>
    );
  const contacts = directory.data as Contact[];
  const photos = await getCharacterPortraitSignedUrls(
    supabase,
    contacts.filter((c) => c.id.startsWith("p:")).map((c) => c.id.slice(2)),
  );
  for (const c of contacts) c.photo = c.path ? npcImageUrl(c.path) : (photos.get(c.id.slice(2)) ?? null);
  const operators = admin ? await queryNight<Operators>("mail", "operators", {}) : null;
  const original = operators ? await queryNight<Directory>("mail", "directory", { team: true }) : null;
  const identities = actors ?? [];
  return (
    <>
      {operators && original && <Delegation operators={operators} directory={original} />}
      <Hub
        key={actor}
        actor={actor}
        account={user.id}
        contacts={contacts}
        identities={identities}
        admin={admin}
        initial={list.data as unknown as Snapshot}
        sms={params.channel === "sms"}
      />
      <Link className="com-legacy" href={back + "&folder=all"}>
        Conversas anteriores{previous ? " (" + previous + ")" : ""}
      </Link>
    </>
  );
}
