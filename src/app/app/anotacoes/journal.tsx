"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { Feather, BookOpen, Star, Search } from "lucide-react";
import type { Entry } from "@/lib/night";
import { changeNight } from "@/lib/night-actions";
import { Categories, type Category } from "./categories";
import { usePen } from "./pen";
import type { Handwriting } from "./handwriting";
import { DiaryVisibility, type Visibility } from "./visibility";
import { Book } from "./book";
import { searchText, sound } from "./ink";

export function Journal({
  pc,
  visibility,
  initial,
  categories,
  handwriting,
}: {
  pc: string;
  visibility: Visibility | null;
  initial: Entry[];
  categories: Category[] | null;
  handwriting: Handwriting;
}) {
  const pen = usePen(pc, handwriting);
  const [groups, setGroups] = useState(categories ?? []);
  const [filter, select] = useState<string | null>(null);
  const [favorites, onlyStars] = useState(false);
  const [preview, setPreview] = useState(false);
  const [items, setItems] = useState(initial);
  const [active, setActive] = useState(initial[0]?.id);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"created_at" | "updated_at">("updated_at");

  const [state, setState] = useState<"saved" | "dirty" | "saving" | "error" | "deleting">("saved");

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
      category: filter ?? "",
      pinned: false,
      created_at: now,
      updated_at: now,
      revision: 0,
    };
    sound(true);
    setActive(entry.id);
    setPreview(false);
    setSearch("");
    onlyStars(false);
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
      setPreview(false);
      setActive(next[0]?.id);
    } catch {
      alert("Não foi possível excluir. Atualize a página.");
    } finally {
      setState("saved");
    }
  }
  const counts = new Map<string, number>();
  for (const item of items) if (item.category) counts.set(item.category, 1 + (counts.get(item.category) ?? 0));
  const all = [
    ...groups,
    ...Array.from(counts.keys())
      .filter((n) => !groups.some((g) => g.name === n))
      .map((name) => ({ name, icon: "Feather" })),
  ];
  const visible = items
    .filter(
      (e) =>
        (!favorites || e.pinned) &&
        (!filter || e.category === filter) &&
        (!search ||
          [e.title, e.category, searchText(e.body)].join(" ").toLowerCase().includes(search.toLowerCase())),
    )
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b[sort].localeCompare(a[sort]));
  function changed(groups: Category[], from: string, to: string) {
    setGroups(groups);
    if (from && from !== to) {
      setItems((list) =>
        list.map((e) => (e.category === from ? { ...e, category: to, revision: e.revision + 1 } : e)),
      );
      if (filter === from) select(to || null);
    }
  }
  function filterBy(name: string | null, stars = false) {
    select(name);
    onlyStars(stars);
  }
  return (
    <div className="diary-desk">
      <aside className="silver-frame">
        <button className="diary-new" disabled={busy} onClick={create}>
          <Feather /> Nova anotação
        </button>
        <DiaryVisibility key={pc} pc={pc} initial={visibility} />
        <label className="diary-search">
          <Search />
          <input
            aria-label="Pesquisar no diário"
            placeholder="Pesquisar no diário"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <h2>Categorias</h2>
        <button aria-pressed={!filter && !favorites} onClick={() => filterBy(null)}>
          <BookOpen />
          Todas as anotações<small>({items.length})</small>
        </button>
        <button aria-pressed={favorites} onClick={() => filterBy(null, true)}>
          <Star />
          Favoritas<small>({items.filter((e) => e.pinned).length})</small>
        </button>
        <fieldset disabled={busy}>
          <Categories
            pc={pc}
            available={categories !== null}
            groups={all}
            counts={counts}
            active={filter}
            select={filterBy}
            changed={changed}
          />
        </fieldset>
        <h2>Minhas anotações</h2>
        <select
          value={sort}
          aria-label="Ordenar por data"
          onChange={(e) => setSort(e.target.value === "created_at" ? "created_at" : "updated_at")}
        >
          <option value="updated_at">Últimas alterações</option>
          <option value="created_at">Data de criação</option>
        </select>
        {visible.map((e) => (
          <button
            key={e.id}
            className="diary-entry"
            aria-pressed={active === e.id}
            disabled={busy && active !== e.id}
            onClick={() => {
              if (active !== e.id) sound(true);
              setActive(e.id);
              setPreview(false);
            }}
          >
            <span>
              {e.title || "Sem título"}
              <time>{new Date(e.created_at).toLocaleDateString("pt-BR", { dateStyle: "long" })}</time>
            </span>
            <Star fill={e.pinned ? "currentColor" : "none"} />
          </button>
        ))}
        {!visible.length && (
          <small>{items.length ? "Nenhuma anotação encontrada." : "Seu diário está em branco."}</small>
        )}
      </aside>
      <div className="diary-work" style={pen.style}>
        {!current && <div className="diary-tools">{pen.button}</div>}
        {pen.panel}
        {pen.error}
        {current ? (
          <Book
            key={current.id}
            entry={current}
            pen={pen.button}
            handwriting={pen.value}
            groups={all}
            update={update}
            remove={remove}
            busy={busy}
            disabled={state === "deleting"}
            preview={preview}
            toggle={() => setPreview(!preview)}
          />
        ) : (
          <div className="diary-book">
            <button className="diary-start" onClick={create}>
              Começar a escrever…
            </button>
          </div>
        )}
        {current && (
          <div className="diary-save" role="status">
            {state === "error"
              ? "Não foi possível salvar. Confira a conexão ou copie o texto antes de recarregar."
              : state === "saved"
                ? "Salvo"
                : state === "deleting"
                  ? "Excluindo…"
                  : "Salvando…"}
            {state === "error" && <button onClick={() => void flush()}>Tentar novamente</button>}
          </div>
        )}
      </div>
    </div>
  );
}
