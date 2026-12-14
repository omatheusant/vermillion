"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Smartphone } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { MailBox } from "./mail";
import { Sms } from "./sms";
import { Modal } from "./controls";
import { when, type Contact, type Snapshot, type Run, type Session } from "./types";

export function Hub({
  actor,
  account,
  contacts,
  identities,
  admin,
  initial,
  sms,
}: {
  actor: string;
  account: string;
  contacts: Contact[];
  identities: (Contact & { count: number })[];
  admin: boolean;
  initial: Snapshot;
  sms: boolean;
}) {
  const [chat, switchTo] = useState(sms),
    [data, set] = useState(initial),
    [error, warn] = useState(""),
    [audit, log] = useState<{ username: string; person: string; created: string; action: string }[] | null>(null);
  const [search, find] = useState(""),
    [limit, more] = useState(80);
  const router = useRouter();
  const run = useCallback<Run>(
    async (op, p = {}) => {
      try {
        const { data, error } = await createClient().rpc("vm_communications", { op, p: { ...p, actor } });
        if (error) throw error;
        if (!["audit", "history", "list", "typing"].includes(op)) window.dispatchEvent(new Event("comm-change"));
        return data;
      } catch {
        warn("Não foi possível concluir. Confira sua conexão, os dados e as permissões.");
        return null;
      }
    },
    [actor],
  );
  useEffect(() => {
    const db = createClient();
    let timer: ReturnType<typeof setTimeout>;
    const channel = db
      .channel("communications-" + actor)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "vm_comm_updates", filter: "person=eq." + actor },
        () => {
          clearTimeout(timer);
          timer = setTimeout(() => window.dispatchEvent(new Event("comm-change")), 120);
        },
      )
      .subscribe();
    return () => {
      clearTimeout(timer);
      void db.removeChannel(channel);
    };
  }, [actor]);
  useEffect(() => {
    let version = 0;
    async function refresh() {
      if (document.hidden) return;
      const current = ++version;
      const result = await run("list", { search: chat ? "" : search, limit });
      if (current === version && result) set(result as unknown as Snapshot);
    }
    const delay = setTimeout(refresh, 160),
      timer = setInterval(refresh, 3500);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("comm-change", refresh);
    return () => {
      version++;
      clearTimeout(delay);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("comm-change", refresh);
    };
  }, [run, search, chat, limit]);
  const person = (id: string) =>
    contacts.find((c) => c.id === id) ??
    identities.find((c) => c.id === id) ?? {
      id,
      name: id === actor ? "Você" : id?.startsWith("s:") ? "Narração" : "Indisponível",
    };
  const session: Session = { actor, account, contacts, data, run, person };
  return (
    <div className="com">
      {identities.length > 0 && (
        <div className="cr">
          <label>
            Atuar como{" "}
            <select
              value={actor}
              onChange={(e) =>
                router.push("?speaker=" + encodeURIComponent(e.target.value) + "&channel=" + (chat ? "sms" : "email"))
              }
            >
              {identities.map((a) => (
                <option value={a.id} key={a.id}>
                  {a.name} {a.count ? "(" + a.count + ")" : ""}
                </option>
              ))}
            </select>
          </label>
          {admin && <button onClick={async () => log((await run("audit")) as typeof audit)}>Registros</button>}
        </div>
      )}
      {audit && (
        <Modal title="Registros do Conselho" close={() => log(null)}>
          {audit.map((a, i) => (
            <p key={i}>
              {when(a.created)} · {a.username} · {person(a.person).name} · {a.action}
            </p>
          ))}
        </Modal>
      )}
      <nav className="channels" aria-label="Canais">
        <button aria-pressed={!chat} onClick={() => switchTo(false)}>
          <Mail /> E-mail {data.email || ""}
        </button>
        <button aria-pressed={chat} onClick={() => switchTo(true)}>
          <Smartphone /> SMS {data.sms + data.invites + data.alerts || ""}
        </button>
      </nav>
      {error && (
        <button className="com-warn" role="alert" onClick={() => warn("")}>
          {error} ×
        </button>
      )}
      {data.requests.map((i) => (
        <div className="cr" key={i.room}>
          {person(i.from).name} convidou você para {i.title}
          <button onClick={() => run("accept", { room: i.room })}>Aceitar</button>
          <button onClick={() => run("reject", { room: i.room })}>Recusar</button>
        </div>
      ))}
      {!!data.notices.length && (
        <details>
          <summary>{data.alerts} avisos</summary>
          {data.notices.map((n, i) => (
            <p key={i}>{n}</p>
          ))}
          <button onClick={() => run("dismiss")}>Dispensar avisos</button>
        </details>
      )}
      {chat ? (
        <Sms s={session} />
      ) : (
        <MailBox
          s={session}
          search={search}
          find={find}
          more={data.mail.length === limit ? () => more(limit + 80) : undefined}
        />
      )}
    </div>
  );
}
