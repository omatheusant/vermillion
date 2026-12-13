"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { dateText, type Directory, type Thread, type Letter, type Operators, type Fields } from "@/lib/night";
import { changeNight } from "@/lib/night-actions";
import { Face, useChange } from "@/components/vermillion/night-controls";

function Delegation({ directory, operators }: { directory: Directory; operators: Operators }) {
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
  selected,
  pc,
  letters,
  directory,
  operators,
}: {
  rows: Thread[];
  selected?: string;
  pc?: string;
  letters: Letter[];
  directory: Directory;
  operators: Operators | null;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("active");
  const [npc, setNpc] = useState("");
  const [target, setTarget] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [readError, setReadError] = useState(false);
  const history = useRef<HTMLDivElement>(null);
  const { save, pending, notice } = useChange();
  const scope: Fields = pc ? { pc, team: false } : { team: true };
  const link = (id: string) => "?" + new URLSearchParams({ ...(pc && { pc }), thread: id }).toString();
  const room = rows.find((t) => t.id === selected);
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
  const matches = rows.filter(
    (r) =>
      (filter === "unread" ? r.unread > 0 : r.archived === (filter === "archived")) &&
      [r.name, r.identity, r.preview].join(" ").toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="stack">
      {operators && <Delegation directory={directory} operators={operators} />}
      <div className="split reader">
        <aside className="stack panel silver-frame">
          <Link className="night-button" href={link("")}>
            Nova conversa
          </Link>
          <input
            placeholder="Pesquisar conversas"
            aria-label="Pesquisar conversas"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select aria-label="Mostrar conversas" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="active">Recebidas</option>
            <option value="unread">Pendentes</option>
            <option value="archived">Arquivadas</option>
          </select>
          <nav className="max-h-96 overflow-y-auto" aria-label="Conversas">
            {!matches.length && <p className="muted">Nenhuma conversa nesta lista.</p>}
            {matches.map((r) => (
              <Link
                className="ruled flex items-center gap-3"
                key={r.id}
                href={link(r.id)}
                aria-current={r.id === selected ? "page" : undefined}
              >
                <Face photo={r.photo} />
                <div className="min-w-0">
                  <strong>{r.name}</strong>
                  {r.unread > 0 && (
                    <span className="ml-2 text-accent-crimson-bright">{r.unread} não lidas</span>
                  )}
                  <p className="muted">
                    {r.mode} {r.identity}
                  </p>
                  <p className="truncate">{r.preview}</p>
                </div>
              </Link>
            ))}
          </nav>
        </aside>
        <form
          className="stack panel silver-frame"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!text.trim()) return;
            const id = await save("mail.send", {
              ...scope,
              ...(room ? { thread: room.id } : { target, ...(!pc && npc && { npc }) }),
              body: text,
            });
            if (typeof id === "string") {
              setDrafts((old) => ({ ...old, [key]: "" }));
              setFilter("active");
              router.replace(link(id), { scroll: false });
            }
          }}
        >
          {room ? (
            <>
              <div className="tools">
                <Face photo={room.photo} />
                <div>
                  <h2>{room.name}</h2>
                  <small>
                    {room.mode} ·{" "}
                    {room.identity ?? (room.mode === "IC" ? "Em personagem" : "Fora de personagem")}
                  </small>
                </div>
                <button
                  className="ml-auto"
                  type="button"
                  disabled={pending}
                  onClick={async () => {
                    if (await save("mail.archive", { ...scope, thread: room.id, archived: !room.archived }))
                      router.replace(link(""));
                  }}
                >
                  {room.archived ? "Restaurar" : "Arquivar"}
                </button>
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
              <h2>Nova conversa</h2>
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
                  Sem destinatários disponíveis. Conversas entre jogadores exigem dois personagens públicos e
                  publicados.
                </p>
              )}
            </>
          )}
          <textarea
            aria-label="Mensagem"
            required
            maxLength={4000}
            value={text}
            disabled={pending}
            placeholder="Escreva sua mensagem…"
            onChange={(e) => setDrafts({ ...drafts, [key]: e.target.value })}
          />
          <button type="submit" disabled={pending || !text.trim() || (!room && !target)}>
            Enviar · {room?.mode ?? (pc || npc ? "IC" : "OOC")}
          </button>
          {readError && <p role="alert">Não foi possível marcar como lida.</p>}
          {notice}
        </form>
      </div>
    </div>
  );
}
