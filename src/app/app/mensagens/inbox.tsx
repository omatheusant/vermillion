"use client";
import { useState, useEffect, useRef } from "react";
import { Archive, Inbox as InboxIcon, Mail, MailOpen, PenLine, Send } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { dateText, type Directory, type Thread, type Letter, type Operators, type Fields } from "@/lib/night";
import { changeNight } from "@/lib/night-actions";
import { Face, useChange } from "@/components/vermillion/night-controls";

export function Delegation({ directory, operators }: { directory: Directory; operators: Operators }) {
  const [npc, setNpc] = useState(directory.npcs[0]?.id ?? "");
  const { save, pending, notice } = useChange();
  return (
    <details className="ruled">
      <summary>Responsáveis pelos NPCs</summary>
      <div className="stack mt-4">
        <label>
          NPC
          <select value={npc} onChange={(e) => setNpc(e.target.value)}>
            {directory.npcs.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}
              </option>
            ))}
          </select>
        </label>
        {operators.staff.map((s) => {
          const enabled = operators.assigned.some((o) => o.npc_id === npc && o.user_id === s.id);
          return (
            <div key={s.id} className="tools">
              {s.name}
              <button
                disabled={pending || !npc}
                onClick={() => void save("mail.assign", { target: s.id, npc, enable: !enabled })}
              >
                {enabled ? "Revogar acesso" : "Autorizar"}
              </button>
            </div>
          );
        })}
        {notice}
      </div>
    </details>
  );
}

export function Inbox({
  rows,
  room,
  folder,
  composing,
  unreadTotal,
  pc,
  letters,
  directory,
  operators,
}: {
  rows: Thread[];
  room?: Thread;
  folder: string;
  composing: boolean;
  unreadTotal: number;
  pc?: string;
  letters: Letter[];
  directory: Directory;
  operators: Operators | null;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const selected = room?.id;
  const [npc, setNpc] = useState("");
  const [target, setTarget] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [readError, setReadError] = useState(false);
  const history = useRef<HTMLDivElement>(null);
  const { save, pending, notice } = useChange();
  const scope: Fields = pc ? { pc, team: false } : { team: true };
  const link = (id: string, box = folder) =>
    "?" + new URLSearchParams({ ...(pc && { pc }), folder: box, ...(id && { thread: id }) }).toString();
  const key = room?.id ?? "new";
  const text = drafts[key] ?? "";
  const through = letters.at(-1)?.seq;
  const unread = room?.unread;
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) router.refresh();
    }, 25000);
    return () => clearInterval(timer);
  }, [router]);
  useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight;
    if (!selected || !unread || !through) return;
    void changeNight("mail.read", {
      ...(pc ? { pc, team: false } : { team: true }),
      thread: selected,
      through,
    })
      .then((ok) => {
        setReadError(!ok);
        if (ok) router.refresh();
      })
      .catch(() => setReadError(true));
  }, [selected, pc, unread, through, router]);
  const matches = rows.filter((r) =>
    [r.name, r.identity, r.preview].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  const folders = [
    ["all", "Conversas", Mail],
    ["received", "Recebidas", InboxIcon],
    ["sent", "Enviadas", Send],
    ["unread", "Não lidas", MailOpen],
    ["archived", "Arquivadas", Archive],
  ] as const;
  const heading = folders.find(([id]) => folder === id)?.[1] ?? "Conversas";
  return (
    <div className="stack">
      {operators && <Delegation directory={directory} operators={operators} />}
      <div className="split reader mailbox">
        <aside className="stack panel silver-frame">
          <Link className="night-button compose" href={link("new") + "#leitura"}>
            <PenLine size={16} />
            Nova mensagem
          </Link>
          <nav className="folders" aria-label="Pastas">
            {folders.map(([id, label, Icon]) => (
              <Link prefetch={false} href={link("", id)} key={id} aria-current={folder === id ? "page" : undefined}>
                <Icon size={15} />
                {label}
                {id === "unread" && <span className="ml-auto">{unreadTotal}</span>}
              </Link>
            ))}
          </nav>
          <input
            type="search"
            placeholder="Pesquisar conversas"
            aria-label="Pesquisar conversas"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <nav className="threads" aria-label="Conversas">
            {!matches.length && <p className="muted">Nenhuma conversa nesta lista.</p>}
            {matches.map((r) => (
              <Link
                key={r.id}
                prefetch={false}
                className="ruled flex items-center gap-3"
                href={link(r.id) + "#leitura"}
                aria-current={r.id === selected ? "page" : undefined}
              >
                <Face photo={r.photo} name={r.name} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <strong className="truncate">{r.name}</strong>
                    {r.unread > 0 && (
                      <span className="counter" aria-label={r.unread + " não lidas"}>
                        {r.unread}
                      </span>
                    )}
                  </div>
                  <small className="muted">
                    {r.mode}
                    {r.identity && " · " + r.identity}
                    {r.demo && " · Demonstração"}
                  </small>
                  <p className="truncate">{r.preview}</p>
                </div>
              </Link>
            ))}
          </nav>
        </aside>
        {!room && !composing ? (
          <section className="panel silver-frame mail-rest stack">
            <h2>{heading}</h2>
            <div data-divider aria-hidden />
            <MailOpen size={32} strokeWidth={1} aria-hidden />
            <p className="narrative">
              {matches.length ? "Escolha uma conversa para ler." : "Nenhuma carta por aqui."}
            </p>
            {matches[0] && (
              <Link className="link-gilded" href={link(matches[0].id) + "#leitura"}>
                Abrir conversa com {matches[0].name}
              </Link>
            )}
          </section>
        ) : (
          <form
            id="leitura"
            tabIndex={-1}
            className="stack panel silver-frame mail-reader"
            onSubmit={async (e) => {
              e.preventDefault();
              if (room?.demo || !text.trim()) return;
              const id = await save("mail.send", {
                ...scope,
                ...(room ? { thread: room.id } : { target, ...(!pc && npc && { npc }) }),
                body: text,
              });
              if (typeof id === "string") {
                setDrafts((old) => ({ ...old, [key]: "" }));

                setQuery("");
                router.replace(link(id, "all"), { scroll: false });
              }
            }}
          >
            {room ? (
              <>
                <div className="tools">
                  <Face photo={room.photo} name={room.name} />
                  <div>
                    <h2>{room.name}</h2>
                    <small>
                      {room.mode} ·{" "}
                      {room.identity ?? (room.mode === "IC" ? "Em personagem" : "Fora de personagem")}
                    </small>
                  </div>
                  {!room.demo && (
                    <button
                      className="ml-auto"
                      type="button"
                      disabled={pending}
                      onClick={async () => {
                        if (
                          await save("mail.archive", { ...scope, thread: room.id, archived: !room.archived })
                        )
                          router.replace(link(""));
                      }}
                    >
                      {room.archived ? "Restaurar" : "Arquivar"}
                    </button>
                  )}
                </div>
                <div
                  ref={history}
                  role="log"
                  aria-label="Histórico"
                  className="stack overflow-y-auto max-h-96 py-3"
                >
                  {letters.map((l) => (
                    <div
                      key={l.seq}
                      className={
                        "max-w-[88%] rounded-lg border border-white/20 p-3 " +
                        (l.mine ? "self-end bg-surface-wine" : "self-start bg-surface-ebony")
                      }
                    >
                      <p className="whitespace-pre-wrap">{l.body}</p>
                      <small className="muted">
                        {l.mine ? "Você" : room.name} · {dateText(l.sent_at)}
                      </small>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <h2>Nova mensagem</h2>
                {!pc && (
                  <label>
                    Remetente
                    <select value={npc} onChange={(e) => setNpc(e.target.value)}>
                      <option value="">Narração · OOC</option>
                      {directory.npcs.map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.name} · IC
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  Personagem destinatário
                  <select required value={target} onChange={(e) => setTarget(e.target.value)}>
                    <option value="">Escolha um personagem</option>
                    {directory.players.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                {!directory.players.length && (
                  <p className="muted">
                    Sem destinatários disponíveis. Conversas entre jogadores exigem dois personagens públicos
                    e publicados.
                  </p>
                )}
              </>
            )}
            {room?.demo ? (
              <p className="muted ruled">
                Demonstração local · Esta conversa fictícia é apenas para leitura.
              </p>
            ) : (
              <>
                <textarea
                  aria-label="Mensagem"
                  required
                  maxLength={4000}
                  value={text}
                  disabled={pending}
                  placeholder={room ? "Escreva sua resposta…" : "Escreva sua mensagem…"}
                  onChange={(e) => setDrafts({ ...drafts, [key]: e.target.value })}
                />
                <button type="submit" disabled={pending || !text.trim() || (!room && !target)}>
                  {room ? "Responder" : "Enviar"} · {room?.mode ?? (pc || npc ? "IC" : "OOC")}
                </button>
              </>
            )}
            {readError && <p role="alert">Não foi possível marcar como lida.</p>}
            {notice}
          </form>
        )}
      </div>
    </div>
  );
}
