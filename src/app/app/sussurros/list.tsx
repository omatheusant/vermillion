"use client";
import { useState } from "react";
import { categories, dateText, type Whisper } from "@/lib/night";
import { useChange } from "@/components/vermillion/night-controls";
function Editor({ row }: { row?: Whisper }) {
  const { save, pending, notice } = useChange();
  const [saved, setSaved] = useState(false);
  return (
    <form
      className="stack panel silver-frame"
      onChange={() => setSaved(false)}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        if (
          await save("whispers.save", {
            ...(row && { id: row.id }),
            title: String(f.get("title")),
            category: String(f.get("category")),
            summary: String(f.get("summary")),
            body: String(f.get("body")),
            status: String(f.get("status")),
            pinned: f.has("pinned"),
          })
        ) {
          setSaved(true);
          if (!row) form.reset();
        }
      }}
    >
      <p className="muted">
        Use apenas informações públicas da crônica. Não revele segredos de personagens ou da equipe.
      </p>
      <label>
        Título
        <input name="title" maxLength={140} required defaultValue={row?.title} />
      </label>
      <label>
        Categoria
        <select name="category" defaultValue={row?.category}>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Resumo
        <textarea required name="summary" maxLength={500} defaultValue={row?.summary} />
      </label>
      <label>
        Texto completo
        <textarea required name="body" maxLength={30000} defaultValue={row?.body} />
      </label>
      <label>
        Estado
        <select name="status" defaultValue={row?.status ?? "draft"}>
          <option value="draft">Rascunho</option>
          <option value="published">Publicado</option>
          <option value="archived">Arquivado</option>
        </select>
      </label>
      <label>
        <span>
          <input type="checkbox" name="pinned" defaultChecked={row?.pinned} /> Fixar
        </span>
      </label>
      <div className="tools">
        <button type="submit" disabled={pending}>
          Salvar
        </button>
        {row && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (confirm("Excluir esta publicação?")) void save("whispers.delete", { id: row.id });
            }}
          >
            Excluir
          </button>
        )}
      </div>
      {row?.editor && <small>Responsável interno · {row.editor}</small>}
      {notice}
      {saved && <p role="status">Salvo.</p>}
    </form>
  );
}
export function WhisperList({
  rows,
  manage = false,
  openId,
}: {
  rows: Whisper[];
  manage?: boolean;
  openId?: string;
}) {
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState("");
  const matches = rows.filter(
    (w) =>
      (!category || category === w.category) &&
      [w.title, w.summary, w.body].join(" ").toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="stack">
      {manage && (
        <details>
          <summary>Nova publicação</summary>
          <Editor />
        </details>
      )}
      <div className="split">
        <input
          aria-label="Pesquisar sussurros"
          placeholder="Pesquisar sussurros"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select aria-label="Filtrar categoria" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Todas as categorias</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      {!matches.length && <p>Nenhum resultado.</p>}
      {matches
        .sort((a, b) => Number(b.id === openId) - Number(a.id === openId))
        .map((w) => (
          <details key={w.id} className="ruled" open={w.id === openId}>
            <summary>
              <span className="text-accent-crimson-bright">
                {w.pinned ? "Fixado · " : ""}
                {w.category}
                {!manage && w.demo ? " · demonstração" : ""}
                {["Rumor", "Fofoca"].includes(w.category) ? " · não confirmado" : ""}
              </span>{" "}
              {w.published_at && dateText(w.published_at)}{" "}
              {manage && (
                <strong>
                  {w.demo ? "Demonstração · " : ""}
                  {{ draft: "Rascunho", published: "Publicado", archived: "Arquivado" }[w.status]}
                </strong>
              )}
              <span className="narrative block my-2">{w.title}</span>
              {w.summary}
            </summary>
            {manage ? <Editor row={w} /> : <p className="mt-5 whitespace-pre-wrap leading-7">{w.body}</p>}
          </details>
        ))}
    </div>
  );
}
