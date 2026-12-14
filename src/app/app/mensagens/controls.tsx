/* eslint-disable @next/next/no-img-element -- Mídias privadas usam a sessão do navegador em cada requisição. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { Paperclip, Smile, X } from "lucide-react";
import { mediaUrl, type Session, type Message, type Media } from "./types";
const Picker = dynamic(
  async () => {
    const [{ default: PickerUI, Theme, EmojiStyle }, { default: data }] = await Promise.all([
      import("emoji-picker-react"),
      import("emoji-picker-react/data/emojis-pt"),
    ]);
    return function LocalPicker({ pick, recent }: { pick: (e: string) => void; recent: string[] }) {
      return (
        <PickerUI
          emojiData={data}
          suggestedEmojis={recent}
          theme={Theme.DARK}
          emojiStyle={EmojiStyle.NATIVE}
          width="100%"
          height={360}
          searchPlaceHolder="Pesquisar emojis"
          previewConfig={{ showPreview: false }}
          onEmojiClick={(e) => pick(e.emoji)}
        />
      );
    };
  },
  { ssr: false },
);
export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <div className="cr">
        <strong>{title}</strong>
        <button aria-label="Fechar" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Emoji({ s, pick, plus = false }: { s: Session; pick: (e: string) => void; plus?: boolean }) {
  const [show, toggle] = useState(false),
    [recent, set] = useState<string[]>([]);
  const key = "vermillion-emoji-" + s.account;
  function choose(e: string) {
    try {
      localStorage.setItem(key, JSON.stringify([e, ...recent.filter((x) => x !== e)].slice(0, 12)));
    } catch {}
    toggle(false);
    pick(e);
  }
  return (
    <>
      <button
        type="button"
        aria-label="Escolher emoji"
        onClick={() => {
          try {
            set(JSON.parse(localStorage.getItem(key) || "[]"));
          } catch {}
          toggle(true);
        }}
      >
        {plus ? "+" : <Smile />}
      </button>
      {show && (
        <Modal title="Emojis" close={() => toggle(false)}>
          <div className="quick">
            {[
              ...new Set([
                ...recent,
                ..."❤️ 😂 🤣 😭 😍 🥰 😘 🥺 😮 😡 😏 🙄 🤔 🤭 👍 👎 👏 🙏 🔥 👀 💀 🖤 ✨ 🩸 🦇 🧛 🥀 🌙 🍷 🥂 🕯️ ⚰️ 😈".split(
                  " ",
                ),
              ]),
            ].map((e) => (
              <button key={e} onClick={() => choose(e)}>
                {e}
              </button>
            ))}
          </div>
          <Picker pick={choose} recent={recent} />
        </Modal>
      )}
    </>
  );
}
export function People({
  s,
  to,
  set,
  single = false,
  exclude = [],
}: {
  s: Session;
  to: string[];
  set: (v: string[]) => void;
  single?: boolean;
  exclude?: string[];
}) {
  const [q, search] = useState("");
  const options = s.contacts.filter(
    (c) =>
      c.id !== s.actor &&
      !to.includes(c.id) &&
      !exclude.includes(c.id) &&
      c.name.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div>
      <div className="cr">
        {to.map((id) => (
          <button key={id} onClick={() => set(to.filter((x) => x !== id))}>
            {s.person(id).name} ×
          </button>
        ))}
      </div>
      <input
        aria-label="Buscar destinatário"
        placeholder="Pesquisar personagens…"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      <select
        aria-label="Adicionar destinatário"
        value=""
        onChange={(e) => {
          set(single ? [e.target.value] : [...to, e.target.value]);
          search("");
        }}
      >
        <option value="" disabled>
          {options.length ? "Selecionar destinatário" : "Sem resultados"}
        </option>
        {options.map((c) => (
          <option value={c.id} key={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </div>
  );
}
export function Upload({
  s,
  files,
  set,
  photo = false,
  pending,
}: {
  s: Session;
  files: string[];
  set: (v: string[]) => void;
  photo?: boolean;
  pending: (value: boolean) => void;
}) {
  const [busy, wait] = useState(false),
    [error, warn] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        hidden
        ref={ref}
        type="file"
        accept={"image/jpeg,image/png,image/webp" + (photo ? "" : ",video/mp4,video/webm,application/pdf")}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          wait(true);
          pending(true);
          warn(false);
          try {
            if (f.size > 4194304) throw Error();
            const result = await fetch(
              "/app/mensagens/media?" + new URLSearchParams({ actor: s.actor, name: f.name }),
              { method: "POST", body: f },
            );
            if (!result.ok) throw Error();
            set([...files, (await result.json()).id]);
          } catch {
            warn(true);
          } finally {
            wait(false);
            pending(false);
          }
        }}
      />
      <button
        disabled={busy || files.length >= (photo ? 1 : 5)}
        aria-label="Anexar"
        title="Até 4 MB"
        onClick={() => ref.current?.click()}
      >
        <Paperclip />
        {busy ? "…" : photo ? "Foto" : ""}
      </button>
      {files.map((id, i) => (
        <button disabled={busy} key={id} onClick={() => set(files.filter((x) => x !== id))}>
          {photo ? <img width="50" src={mediaUrl(s.actor, id)} alt="Foto" /> : "Anexo " + (i + 1)} ×
        </button>
      ))}
      {error && <small role="alert">Falha no envio. Confira formato e tamanho (até 4 MB).</small>}
    </>
  );
}
export function Files({ s, files }: { s: Session; files: Media[] }) {
  return files.map((f) => {
    const url = mediaUrl(s.actor, f.id);
    return f.mime.startsWith("video/") ? (
      <video key={f.id} controls preload="none" src={url} />
    ) : (
      <a key={f.id} href={url} target="_blank" rel="noopener noreferrer">
        {f.mime.startsWith("image/") ? <img loading="lazy" alt={f.name} src={url} /> : f.name}
      </a>
    );
  });
}
export function useHistory(s: Session, id: string, chat = false, filter = "") {
  const [rows, set] = useState<Message[]>([]),
    [limit, more] = useState(40);
  const { run } = s;
  useEffect(() => {
    let version = 0;
    async function refresh() {
      if (document.hidden) return;
      const current = ++version;
      const dest = chat ? { room: id } : { thread: id };
      const messages = (await run("history", { ...dest, limit, filter: filter || undefined })) as unknown as
        Message[] | null;
      if (version !== current) return;
      set(messages ?? []);
      if (!document.hidden && !filter && messages?.some((m) => !m.seen))
        await run("read", { ...dest, id: messages.at(-1)?.seq });
    }
    void refresh();
    const timer = setInterval(refresh, 3000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("comm-change", refresh);
    return () => {
      version++;
      clearInterval(timer);
      window.removeEventListener("comm-change", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [run, id, chat, filter, limit]);
  return { rows, older: rows.length === limit && <button onClick={() => more(limit + 40)}>Mais antigas</button> };
}
