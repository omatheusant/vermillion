import { useRef, useState } from "react";
import { Archive, Inbox, Mail, FileText, Send, Star, Trash2, PenLine, Paperclip, Search } from "lucide-react";
import { Face } from "@/components/vermillion/night-controls";
import { Emoji, Files, People, Upload, useHistory } from "./controls";
import { when, type Session, type Draft, type Letter } from "./types";
const blank: Draft = { to: [], subject: "", body: "", files: [] };
const folders = ["Recebidos", "Enviados", "Não lidos", "Rascunhos", "Importantes", "Arquivados", "Lixeira"];
function Compose({ s, start, close }: { s: Session; start: Draft; close: () => void }) {
  const [d, set] = useState(start),
    [busy, wait] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  function insert(mark: string, end = "") {
    const t = input.current!;
    const a = t.selectionStart,
      b = t.selectionEnd;
    set({ ...d, body: d.body.slice(0, a) + mark + d.body.slice(a, b) + end + d.body.slice(b) });
    requestAnimationFrame(() => {
      t.focus();
      t.setSelectionRange(a + mark.length, b + mark.length);
    });
  }
  async function submit(op: string) {
    wait(true);
    if ((op === "discard" && !d.draft) || (await s.run(op, { ...d }))) close();
    wait(false);
  }
  return (
    <div className="compose">
      <h2>Novo e-mail</h2>
      <People s={s} to={d.to} set={(to) => set({ ...d, to })} />
      <input
        placeholder="Assunto"
        aria-label="Assunto"
        maxLength={200}
        value={d.subject}
        onChange={(e) => set({ ...d, subject: e.target.value })}
      />
      <div className="cr">
        <button onClick={() => insert("**", "**")}>
          <b>Negrito</b>
        </button>
        <button onClick={() => insert("*", "*")}>
          <i>Itálico</i>
        </button>
        <button onClick={() => insert("\n• ")}>Lista</button>
        <Emoji s={s} pick={insert} />
        <Upload pending={wait} s={s} files={d.files} set={(files) => set((prev) => ({ ...prev, files }))} />
      </div>
      <textarea
        ref={input}
        placeholder="Escreva sua mensagem…"
        aria-label="Mensagem"
        maxLength={16000}
        value={d.body}
        onChange={(e) => set({ ...d, body: e.target.value })}
      />
      <div className="cr">
        <button
          className="wine"
          disabled={busy || !d.to.length || !d.subject.trim() || (!d.body.trim() && !d.files.length)}
          onClick={() => submit("email")}
        >
          Enviar
        </button>
        <button disabled={busy} onClick={() => submit("draft")}>
          Salvar rascunho
        </button>
        <button disabled={busy} onClick={() => submit("discard")}>
          Descartar
        </button>
      </div>
    </div>
  );
}
function Thread({ s, id, close, write }: { s: Session; id: string; close: () => void; write: (d: Draft) => void }) {
  const { rows, older } = useHistory(s, id);
  return (
    <>
      <button onClick={close}>← Voltar</button>
      {older}
      {rows.map((m) => {
        function reply(all = false) {
          const to =
            all || m.author === s.actor
              ? [...new Set([m.author, ...m.recipients])].filter((x) => x !== s.actor)
              : [m.author];
          write({ ...blank, to, subject: m.subject, reply: m.seq });
        }
        async function act(op: string, value: boolean) {
          if ((await s.run(op, { id: m.seq, value })) && op !== "star") close();
        }
        return (
          <article key={m.seq}>
            <h3>{m.subject}</h3>
            <div className="cr">
              <Face {...s.person(m.author)} />
              {s.person(m.author).name}
              <small>{when(m.sent)}</small>
            </div>
            <small>Para {m.recipients.map((p) => s.person(p).name).join(", ")}</small>
            <p>
              {m.body
                .split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/)
                .map((t, i) =>
                  i % 2 ? (
                    t.startsWith("**") ? (
                      <strong key={i}>{t.slice(2, -2)}</strong>
                    ) : (
                      <em key={i}>{t.slice(1, -1)}</em>
                    )
                  ) : (
                    t
                  ),
                )}
            </p>
            <Files s={s} files={m.files} />
            <div className="cr">
              <button onClick={() => reply()}>Responder</button>
              <button onClick={() => reply(true)}>Responder a todos</button>
              <button onClick={() => write({ ...blank, subject: "Enc: " + m.subject, body: m.body })}>
                Encaminhar texto
              </button>
              <button aria-label="Importante" aria-pressed={m.starred} onClick={() => act("star", !m.starred)}>
                <Star />
              </button>
              <button onClick={() => act("seen", !m.seen)}>
                {m.seen ? "Marcar como não lido" : "Marcar como lido"}
              </button>
              <button onClick={() => act("archive", !m.archived)}>{m.archived ? "Desarquivar" : "Arquivar"}</button>
              <button onClick={() => act("trash", !m.trash)}>{m.trash ? "Restaurar" : "Lixeira"}</button>
            </div>
          </article>
        );
      })}
    </>
  );
}
export function MailBox({
  s,
  search,
  find,
  more,
}: {
  s: Session;
  search: string;
  find: (v: string) => void;
  more?: () => void;
}) {
  const [folder, go] = useState(0),
    [draft, write] = useState<Draft | null>(null),
    [thread, open] = useState(""),
    [show, toggle] = useState(!!search);
  function close() {
    open("");
    write(null);
  }
  function matches(m: Letter) {
    return m.trash
      ? folder === 6
      : [!m.archived && m.author !== s.actor, m.author === s.actor, !m.seen, false, m.starred, m.archived, false][
          folder
        ];
  }
  const letters = s.data.mail.filter(matches);
  return (
    <div className="com-grid">
      <aside className="silver-frame">
        <button
          className="wine new"
          onClick={() => {
            close();
            write({ ...blank });
          }}
        >
          <PenLine /> Novo e-mail
        </button>
        {[Inbox, Send, Mail, FileText, Star, Archive, Trash2].map((Icon, i) => (
          <button
            key={i}
            aria-pressed={folder === i}
            onClick={() => {
              close();
              go(i);
            }}
          >
            <Icon />
            {folders[i]}
            {i === 0 && s.data.email > 0 && <b>{s.data.email}</b>}
          </button>
        ))}
      </aside>
      <section className="silver-frame">
        {draft ? (
          <Compose s={s} start={draft} close={close} />
        ) : thread ? (
          <Thread key={thread} s={s} id={thread} close={close} write={write} />
        ) : (
          <>
            <div className="cr">
              <h2>{folder ? folders[folder] : "Caixa de entrada"}</h2>
              {folder !== 3 && (
                <button
                  aria-label="Pesquisar"
                  onClick={() => {
                    toggle(!show);
                    find("");
                  }}
                >
                  <Search />
                </button>
              )}
            </div>
            {show && folder !== 3 && (
              <input
                aria-label="Pesquisar e-mails"
                placeholder="Nome, assunto ou conteúdo…"
                value={search}
                onChange={(e) => find(e.target.value)}
              />
            )}
            {folder === 3
              ? s.data.drafts.map((d) => (
                  <button key={d.draft} onClick={() => write(d)}>
                    {d.subject || "Sem assunto"} · {when(d.sent!)}
                  </button>
                ))
              : letters.map((m) => {
                  const c = s.person(m.author === s.actor ? m.recipients[0] : m.author);
                  return (
                    <div key={m.seq} className={"letter " + (!m.seen ? "fresh" : "")}>
                      <button className="entry" onClick={() => open(m.thread)}>
                        <Face {...c} />
                        <span>
                          {c.name}
                          <strong>{m.subject}</strong>
                          <small>{m.body}</small>
                        </span>
                      </button>
                      <div>
                        <small>{when(m.sent)}</small>
                        <button
                          aria-label="Importante"
                          aria-pressed={m.starred}
                          onClick={() => s.run("star", { id: m.seq, value: !m.starred })}
                        >
                          {m.attached && <Paperclip />}
                          <Star fill={m.starred ? "currentColor" : "none"} />
                        </button>
                      </div>
                    </div>
                  );
                })}
            {!(folder === 3 ? s.data.drafts : letters).length && <p>Nenhuma mensagem nesta pasta.</p>}
            {folder !== 3 && more && <button onClick={more}>Mais mensagens</button>}
          </>
        )}
      </section>
    </div>
  );
}
