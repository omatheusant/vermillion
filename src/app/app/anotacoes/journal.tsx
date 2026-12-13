"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { Bold, Italic, Underline, Heading, List, Quote, Minus } from "lucide-react";
import { dateText, type Entry } from "@/lib/night";
import { changeNight } from "@/lib/night-actions";

function inline(line: string) {
  return line.split(/(\*\*[^*]+\*\*|_[^_]+_|\+\+[^+]+\+\+)/g).map((s, i) => {
    if (i % 2 === 0) return s;
    if (s.startsWith("**")) return <strong key={i}>{s.slice(2, -2)}</strong>;
    if (s.startsWith("++")) return <u key={i}>{s.slice(2, -2)}</u>;
    return <em key={i}>{s.slice(1, -1)}</em>;
  });
}
// Todo o conteúdo é texto escapado pelo React, sem HTML ou URLs executáveis.
export function Preview({ body }: { body: string }) {
  return (
    <article className="whitespace-pre-wrap leading-7 min-h-72">
      {body.split("\n").map((line, i) => {
        if (line === "---") return <hr key={i} className="my-4" />;
        if (line.startsWith("# "))
          return (
            <h3 key={i} className="text-xl my-3">
              {inline(line.slice(2))}
            </h3>
          );
        if (line.startsWith("- "))
          return (
            <ul key={i} className="list-disc pl-5">
              <li>{inline(line.slice(2))}</li>
            </ul>
          );
        if (line.startsWith("> "))
          return (
            <blockquote key={i} className="border-l pl-4">
              {inline(line.slice(2))}
            </blockquote>
          );
        return (
          <p key={i}>
            {inline(line) || null}
            {!line && <br />}
          </p>
        );
      })}
    </article>
  );
}
const marks = [
  ["Negrito", Bold, "**", "**"],
  ["Itálico", Italic, "_", "_"],
  ["Sublinhado", Underline, "++", "++"],
  ["Título", Heading, "# ", ""],
  ["Lista", List, "- ", ""],
  ["Citação", Quote, "> ", ""],
  ["Divisória", Minus, "\n---\n", ""],
] as const;
export function Journal({ pc, initial }: { pc: string; initial: Entry[] }) {
  const [items, setItems] = useState(initial);
  const [active, setActive] = useState(initial[0]?.id);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"created_at" | "updated_at">("updated_at");
  const [preview, setPreview] = useState(false);
  const [state, setState] = useState<"saved" | "dirty" | "saving" | "error" | "deleting">("saved");
  const text = useRef<HTMLTextAreaElement>(null);
  const current = items.find((x) => x.id === active);
  const dirty = useRef<Entry | null>(null);
  const running = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const busy = state !== "saved";
  const flush = useCallback(async () => {
    if (running.current || !dirty.current) return;
    running.current = true;
    setState("saving");
    try {
      while (dirty.current) {
        const entry: Entry = dirty.current;
        const { id, title, body, category, pinned, revision } = entry;
        const ok = await changeNight("journal.save", { id, title, body, category, pinned, revision, pc });
        if (!ok) throw Error();
        const saved: Entry = {
          ...dirty.current,
          revision: revision + 1,
          updated_at: new Date().toISOString(),
        };
        dirty.current = dirty.current === entry ? null : saved;
        setItems((list) => list.map((x) => (x.id === id ? saved : x)));
      }
      setState("saved");
    } catch {
      setState("error");
    } finally {
      running.current = false;
    }
  }, [pc]);
  useEffect(() => {
    const guard = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => {
      window.removeEventListener("beforeunload", guard);
      clearTimeout(timer.current);
      void flush();
    };
  }, [flush]);
  function update(entry: Entry) {
    dirty.current = entry;
    setState("dirty");
    setItems((list) => [entry, ...list.filter((x) => x.id !== entry.id)]);
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 750);
  }
  function create() {
    const now = new Date().toISOString();
    const entry = {
      id: crypto.randomUUID(),
      title: "",
      body: "",
      category: "",
      pinned: false,
      created_at: now,
      updated_at: now,
      revision: 0,
    };
    setActive(entry.id);
    setPreview(false);
    setSearch("");
    update(entry);
  }
  async function remove() {
    if (!current || busy || !confirm("Excluir definitivamente esta anotação?")) return;
    setState("deleting");
    try {
      if (!(await changeNight("journal.delete", { pc, id: current.id, revision: current.revision })))
        throw Error();
      const next = items.filter((e) => e.id !== active);
      setItems(next);
      setActive(next[0]?.id);
    } catch {
      alert("Não foi possível excluir. Atualize a página.");
    } finally {
      setState("saved");
    }
  }
  function insert(before: string, after: string) {
    const editor = text.current;
    if (!editor || !current) return;
    const { selectionStart: start, selectionEnd: end, value } = editor;
    const prefix = !after && start > 0 && value[start - 1] !== "\n" ? "\n" + before : before;
    editor.setRangeText(prefix + value.slice(start, end) + after, start, end);
    editor.focus();
    editor.setSelectionRange(start + prefix.length, end + prefix.length);
    update({ ...current, body: editor.value });
  }
  const visible = items
    .filter((x) => [x.title, x.body, x.category].join(" ").toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b[sort].localeCompare(a[sort]));
  return (
    <div className="split reader">
      <aside className="stack panel silver-frame">
        <button type="button" disabled={busy} onClick={create}>
          Nova anotação
        </button>
        <input
          placeholder="Pesquisar no diário"
          aria-label="Pesquisar no diário"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Ordenar por data"
          value={sort}
          onChange={(e) => setSort(e.target.value === "created_at" ? "created_at" : "updated_at")}
        >
          <option value="updated_at">Últimas alterações</option>
          <option value="created_at">Criação mais recente</option>
        </select>
        <div className="stack max-h-80 overflow-y-auto">
          {visible.map((e) => (
            <button
              className="text-left"
              key={e.id}
              disabled={busy}
              aria-pressed={active === e.id}
              onClick={() => {
                setActive(e.id);
                setPreview(false);
              }}
            >
              {e.pinned ? "◆ " : ""}
              {e.title || e.body.slice(0, 45) || "Sem título"}
              <small className="block mt-1">
                {e.category} · {dateText(e[sort])}
              </small>
            </button>
          ))}
        </div>
      </aside>
      {current ? (
        <section
          className="stack silver-frame panel"
          key={current.id}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) void flush();
          }}
        >
          <fieldset className="stack" disabled={state === "deleting"}>
            <input
              aria-label="Título opcional"
              placeholder="Título opcional"
              maxLength={160}
              value={current.title}
              onChange={(e) => update({ ...current, title: e.target.value })}
            />
            <input
              aria-label="Categoria opcional"
              placeholder="Categoria opcional"
              list="categories"
              maxLength={80}
              value={current.category}
              onChange={(e) => update({ ...current, category: e.target.value })}
            />
            <datalist id="categories">
              {Array.from(new Set(items.map((x) => x.category).filter(Boolean))).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </datalist>
            <div className="tools">
              {!preview &&
                marks.map(([name, Icon, a, b]) => (
                  <button key={name} aria-label={name} title={name} onClick={() => insert(a, b)}>
                    <Icon size={15} />
                  </button>
                ))}
              <button onClick={() => setPreview(!preview)}>{preview ? "Escrever" : "Visualizar"}</button>
            </div>
            {preview ? (
              <Preview body={current.body} />
            ) : (
              <textarea
                ref={text}
                aria-label="Texto da anotação"
                placeholder="Escreva livremente…"
                rows={14}
                maxLength={100000}
                value={current.body}
                onChange={(e) => update({ ...current, body: e.target.value })}
              />
            )}
            <div className="tools">
              <button
                aria-pressed={current.pinned}
                onClick={() => update({ ...current, pinned: !current.pinned })}
              >
                {current.pinned ? "Desafixar" : "Fixar"}
              </button>
              <button disabled={busy} onClick={remove}>
                Excluir
              </button>
              <span role="status" className="muted">
                {state === "error"
                  ? "Falha ou versão desatualizada. Copie o texto antes de recarregar."
                  : state === "saved"
                    ? "Salvo"
                    : state === "deleting"
                      ? "Excluindo…"
                      : "Salvando…"}
              </span>
              {state === "error" && <button onClick={() => void flush()}>Tentar novamente</button>}
            </div>
          </fieldset>
        </section>
      ) : (
        <p className="narrative text-xl">Abra uma anotação ou comece seu diário.</p>
      )}
    </div>
  );
}
