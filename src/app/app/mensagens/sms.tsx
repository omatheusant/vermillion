import { useEffect, useRef, useState } from "react";
import { ArrowLeft, EllipsisVertical, Users, Send, SquarePen } from "lucide-react";
import { Face } from "@/components/vermillion/night-controls";
import { Emoji, Files, Modal, People, Upload, useHistory } from "./controls";
import { Group } from "./groups";
import { when, mediaUrl, type Session, type Room, type Message } from "./types";
function contact(s: Session, r: Room) {
  return r.grouped
    ? { name: r.title, photo: r.photo ? mediaUrl(s.actor, r.photo) : null }
    : s.person(r.people.find((p) => p.id !== s.actor)!.id);
}
function Avatar({ s, r }: { s: Session; r: Room }) {
  return r.grouped && !r.photo ? (
    <span className="face initials">
      <Users />
    </span>
  ) : (
    <Face {...contact(s, r)} />
  );
}
function NewSms({ s, done, text = "" }: { s: Session; done: (id: string) => void; text?: string }) {
  const [to, set] = useState<string[]>([]),
    [body, type] = useState(text),
    [files, attach] = useState<string[]>([]),
    [busy, wait] = useState(false);
  return (
    <div className="compose">
      <People s={s} to={to} set={set} single />
      <textarea
        aria-label="Mensagem"
        value={body}
        maxLength={16000}
        onChange={(e) => type(e.target.value)}
        placeholder="Escreva uma mensagem…"
      />
      <div className="cr">
        <Upload pending={wait} s={s} files={files} set={attach} />
        <Emoji s={s} pick={(e) => type(body + e)} />
        <button
          className="wine"
          disabled={busy || !to.length || (!body.trim() && !files.length)}
          onClick={async () => {
            wait(true);
            const id = await s.run("sms", { to, body, files });
            if (id) done(String(id));
            wait(false);
          }}
        >
          Enviar
        </button>
      </div>
    </div>
  );
}
type Action = { kind: "edit" | "reply" | "forward"; message: Message };
function Bubble({
  s,
  r,
  m,
  quote,
  act,
}: {
  s: Session;
  r: Room;
  m: Message;
  quote?: Message;
  act: (a: Action) => void;
}) {
  const [active, toggle] = useState(false),
    [details, show] = useState(false);
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mine = m.author === s.actor;
  const author = s.person(m.author);
  const args = { room: r.id, id: m.seq };
  const react = (body: string) => {
    toggle(false);
    void s.run("reaction", { ...args, body });
  };
  if (m.system)
    return (
      <small className="event">
        {author.name} · {m.body}
      </small>
    );
  return (
    <div
      className={"bubble " + (mine ? "mine " : "") + (active ? "opened" : "")}
      onTouchStart={() => {
        hold.current = setTimeout(() => toggle(true), 480);
      }}
      onTouchMove={() => clearTimeout(hold.current)}
      onTouchEnd={() => clearTimeout(hold.current)}
    >
      {r.grouped && !mine && (
        <div className="cr">
          <Face {...author} />
          {author.name}
        </div>
      )}
      {quote && !quote.removed && <blockquote>{quote.body.slice(0, 90) || "Anexo"}</blockquote>}
      {m.removed ? (
        "Mensagem excluída"
      ) : (
        <>
          <Files s={s} files={m.files} />
          {m.body}
          <div className="reactbar">
            {"❤️ 😂 😮 😢 😡 👍 🔥".split(" ").map((e) => (
              <button key={e} onClick={() => react(e)}>
                {e}
              </button>
            ))}
            <Emoji plus s={s} pick={react} />
          </div>
          <div className="cr">
            {[...new Set(m.reactions.map((x) => x.emoji))].map((e) => {
              const people = m.reactions.filter((x) => x.emoji === e);
              return (
                <button
                  key={e}
                  title={people.map((x) => s.person(x.person).name).join(", ")}
                  aria-pressed={people.some((x) => x.person === s.actor)}
                  onClick={() => react(e)}
                >
                  {e} {people.length}
                </button>
              );
            })}
          </div>
        </>
      )}
      <small>
        {m.pinned ? "Fixada · " : ""}
        {m.edited ? "Editada · " : ""}
        {when(m.sent)} {mine && (m.receipt ? "✓✓" : "✓")}
        {!m.removed && (
          <button aria-label="Opções da mensagem" onClick={() => toggle(!active)}>
            •••
          </button>
        )}
      </small>
      {active && !m.removed && (
        <div className="cr">
          <button
            onClick={() => {
              act({ kind: "reply", message: m });
              toggle(false);
            }}
          >
            Responder
          </button>
          {m.body && (
            <button
              onClick={() => {
                act({ kind: "forward", message: m });
                toggle(false);
              }}
            >
              Encaminhar texto
            </button>
          )}
          {(!r.grouped || r.admin) && (
            <button onClick={() => s.run("pin", { ...args, value: !m.pinned })}>
              {m.pinned ? "Desafixar" : "Fixar"}
            </button>
          )}
          {mine && (
            <>
              <button
                onClick={() => {
                  act({ kind: "edit", message: m });
                  toggle(false);
                }}
              >
                Editar
              </button>
              <button onClick={() => confirm("Excluir mensagem?") && s.run("delete", args)}>Excluir</button>
            </>
          )}
          {!!m.reactions.length && <button onClick={() => show(true)}>Quem reagiu</button>}
        </div>
      )}
      {details && (
        <Modal title="Reações" close={() => show(false)}>
          {m.reactions.map((x) => (
            <p key={x.person + x.emoji}>
              {s.person(x.person).name} {x.emoji}
            </p>
          ))}
        </Modal>
      )}
    </div>
  );
}
function Timeline({ s, r, filter, act }: { s: Session; r: Room; filter: string; act: (a: Action) => void }) {
  const { rows, older } = useHistory(s, r.id, true, filter);
  const list = useRef<HTMLDivElement>(null),
    bottom = useRef(true);
  const last = rows.at(-1)?.seq;
  useEffect(() => {
    const el = list.current;
    if (el && bottom.current) el.scrollTop = el.scrollHeight;
  }, [last]);
  return (
    <div
      className="timeline"
      role="log"
      ref={list}
      onScroll={(e) => {
        const el = e.currentTarget;
        bottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      }}
    >
      {older}
      {rows.map((m) => (
        <Bubble
          key={m.seq}
          s={s}
          r={r}
          m={m}
          act={act}
          quote={m.reply ? rows.find((x) => x.seq === m.reply) : undefined}
        />
      ))}
      {!rows.length && <small>Nenhuma mensagem.</small>}
    </div>
  );
}
function Conversation({ s, r, done }: { s: Session; r: Room; done: (id: string) => void }) {
  const [menu, toggle] = useState(false),
    [filter, view] = useState(""),
    [body, type] = useState(""),
    [files, set] = useState<string[]>([]),
    [action, act] = useState<Action>(),
    [busy, wait] = useState(false);
  const typing = useRef(0),
    input = useRef<HTMLTextAreaElement>(null);
  const room = r.id,
    edit = action?.kind === "edit",
    allowed = !r.locked || r.admin;
  const writers = r.people.filter((p) => p.typing && p.id !== s.actor);
  function stop() {
    if (typing.current) {
      typing.current = 0;
      void s.run("typing", { room, value: false });
    }
  }
  async function send() {
    if (busy || (!body.trim() && !files.length)) return;
    wait(true);
    stop();
    if (
      await s.run(edit ? "edit" : "sms", {
        room,
        body,
        files,
        id: edit ? action.message.seq : undefined,
        reply: action?.kind === "reply" ? action.message.seq : undefined,
      })
    ) {
      act(undefined);
      set([]);
      type("");
      view("");
    }
    wait(false);
  }
  return (
    <section className="silver-frame conversation">
      <div className="cr">
        <button aria-label="Voltar" onClick={() => done("")}>
          <ArrowLeft />
        </button>
        <Avatar s={s} r={r} />
        <button className="room-name" onClick={() => toggle(true)}>
          {contact(s, r).name}
          <small>
            {writers.length
              ? writers.map((p) => s.person(p.id).name).join(", ") + " digitando…"
              : r.grouped
                ? r.people.length + (r.people.length === 1 ? " participante" : " participantes")
                : "Mensagens privadas"}
          </small>
        </button>
        <button aria-label="Opções da conversa" onClick={() => toggle(true)}>
          <EllipsisVertical />
        </button>
      </div>
      {menu && (
        <Modal title={contact(s, r).name} close={() => toggle(false)}>
          {r.grouped && (
            <div className="cr">
              <Avatar s={s} r={r} />
              <small>Criado em {new Date(r.created).toLocaleDateString("pt-BR")}</small>
            </div>
          )}
          <div className="cr">
            {(["mute", "pinRoom", "archiveRoom"] as const).map((op, i) => {
              const value = [r.muted, r.pinned, r.archived][i];
              return (
                <button key={op} aria-pressed={value} onClick={() => s.run(op, { room, value: !value })}>
                  {(value ? ["Reativar", "Desafixar", "Desarquivar"] : ["Silenciar", "Fixar", "Arquivar"])[i]}
                </button>
              );
            })}
            {["pins", "media"].map((f, i) => (
              <button
                key={f}
                onClick={() => {
                  view(f);
                  toggle(false);
                }}
              >
                {i ? "Mídias" : "Fixadas"}
              </button>
            ))}
          </div>
          {r.grouped && (
            <Group
              s={s}
              r={r}
              done={(id) => {
                toggle(false);
                done(id);
              }}
            />
          )}
        </Modal>
      )}
      {filter && <button onClick={() => view("")}>← Todas as mensagens</button>}
      <Timeline
        key={filter}
        s={s}
        r={r}
        filter={filter}
        act={(a) => {
          act(a);
          if (a.kind === "edit") {
            type(a.message.body);
            set([]);
          }
          input.current?.focus();
        }}
      />
      {action?.kind === "forward" ? (
        <Modal title="Encaminhar texto" close={() => act(undefined)}>
          <NewSms
            s={s}
            text={action.message.body}
            done={(id) => {
              act(undefined);
              done(id);
            }}
          />
        </Modal>
      ) : (
        action && (
          <button
            onClick={() => {
              act(undefined);
              if (edit) type("");
            }}
          >
            {edit ? "Editar" : "Responder"} · {action.message.body.slice(0, 65) || "Anexo"} ×
          </button>
        )
      )}
      {allowed ? (
        <div className="cr sendbox">
          {!edit && <Upload pending={wait} s={s} files={files} set={set} />}
          <Emoji s={s} pick={(e) => type(body + e)} />
          <textarea
            rows={1}
            ref={input}
            disabled={busy}
            placeholder="Escreva uma mensagem…"
            aria-label="Mensagem"
            value={body}
            maxLength={16000}
            onBlur={stop}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send();
              }
            }}
            onChange={(e) => {
              type(e.target.value);
              if (Date.now() - typing.current > 3200) {
                typing.current = Date.now();
                void s.run("typing", { room, value: true });
              }
            }}
          />
          <button className="wine" aria-label="Enviar" disabled={busy} onClick={send}>
            <Send />
          </button>
        </div>
      ) : (
        <small>Somente administradores podem enviar.</small>
      )}
    </section>
  );
}
export function Sms({ s }: { s: Session }) {
  const [id, open] = useState(""),
    [dialog, show] = useState(""),
    [q, find] = useState(""),
    [filter, select] = useState(0);
  const room = s.data.rooms.find((r) => r.id === id);
  function done(id: string) {
    open(id);
    show("");
  }
  return (
    <div className={"com-grid sms " + (room ? "opened" : "")}>
      <aside className="silver-frame">
        <div className="cr">
          <h2>Conversas</h2>
          <button aria-label="Nova mensagem" title="Nova mensagem" onClick={() => show("Nova mensagem")}>
            <SquarePen /> Nova mensagem
          </button>
          <button onClick={() => show("Novo grupo")}>Novo grupo</button>
        </div>
        <input
          aria-label="Pesquisar conversas"
          placeholder="Pesquisar conversas…"
          value={q}
          onChange={(e) => find(e.target.value)}
        />
        <div className="cr filters">
          {["Todas", "Não lidas", "Grupos", "Arquivadas"].map((f, i) => (
            <button key={f} aria-pressed={filter === i} onClick={() => select(i)}>
              {f}
            </button>
          ))}
        </div>
        {s.data.rooms
          .filter(
            (r) =>
              (r.archived ? filter === 3 : [true, r.unread, r.grouped, false][filter]) &&
              contact(s, r).name.toLowerCase().includes(q.toLowerCase()),
          )
          .map((r) => (
            <button className="entry" key={r.id} aria-pressed={id === r.id} onClick={() => open(r.id)}>
              <Avatar s={s} r={r} />
              <span>
                {r.pinned ? "◆ " : ""}
                {contact(s, r).name}
                <small>
                  {r.grouped && r.author ? s.person(r.author).name + " · " : ""}
                  {r.body || "Anexo"}
                </small>
              </span>
              <small>
                {when(r.sent || r.created)} {r.unread > 0 && <b>{r.unread}</b>}
              </small>
            </button>
          ))}
      </aside>
      {room ? (
        <Conversation s={s} key={room.id} r={room} done={done} />
      ) : (
        <section className="silver-frame empty">Selecione uma conversa ou inicie uma nova mensagem.</section>
      )}
      {dialog && (
        <Modal title={dialog} close={() => show("")}>
          {dialog === "Novo grupo" ? <Group s={s} done={done} /> : <NewSms s={s} done={done} />}
        </Modal>
      )}
    </div>
  );
}
