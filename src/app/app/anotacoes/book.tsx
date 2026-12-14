import { useCallback, useLayoutEffect, useRef, useState } from "react";
import {
  Bold,
  Italic,
  Underline,
  List,
  ImagePlus,
  Star,
  Trash2,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  PenLine,
} from "lucide-react";
import type { Handwriting } from "./handwriting";
import type { Entry } from "@/lib/night";
import type { Category } from "./categories";
import { Preview } from "./legacy";
import { read, write, illustration, sound, pageBreak } from "./ink";

const tools = [
  ["Negrito", "bold", Bold],
  ["Itálico", "italic", Italic],
  ["Sublinhado", "underline", Underline],
  ["Lista", "insertUnorderedList", List],
] as const;
function turnLeaf(book: HTMLDivElement | null, backwards = false) {
  const leaf = book?.querySelector(".diary-leaf");
  if (leaf && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    leaf.getAnimations().forEach((animation) => animation.cancel());
    leaf.animate(
      [
        { transform: "perspective(1100px) rotateY(0deg)", opacity: 0 },
        { opacity: 1, offset: 0.09 },
        { transform: "perspective(1100px) rotateY(-86deg) skewY(-4deg)", opacity: 1, filter: "brightness(.68)" },
        { opacity: 1, offset: 0.88 },
        { transform: "perspective(1100px) rotateY(-180deg)", opacity: 0 },
      ],
      { duration: 540, easing: "ease-in-out", direction: backwards ? "reverse" : "normal" },
    );
  }
}

export function Book({
  entry,
  update,
  remove,
  busy,
  preview,
  toggle,
  groups,
  pen,
  handwriting,
  disabled,
}: {
  entry: Entry;
  update: (e: Entry) => void;
  remove: () => void;
  busy: boolean;
  preview: boolean;
  toggle: () => void;
  groups: Category[];
  pen: React.ReactNode;
  handwriting: Handwriting;
  disabled: boolean;
}) {
  const editor = useRef<HTMLDivElement>(null),
    legacy = useRef<HTMLDivElement>(null),
    upload = useRef<HTMLInputElement>(null);
  const [original] = useState(entry.body);
  const [page, go] = useState(0),
    [total, count] = useState(1),
    [error, warn] = useState(""),
    [single, mobile] = useState(false);
  const [loading, wait] = useState(false);
  const book = useRef<HTMLDivElement>(null);
  const selection = useRef<Range | null>(null);
  function measure() {
    const el = editor.current!;
    const style = getComputedStyle(el);
    const pages = Number(style.columnCount);
    const unit = (el.clientWidth + parseFloat(style.columnGap)) / pages;
    const cols = Math.max(pages, Math.round((el.scrollWidth - el.clientWidth) / unit) + pages);
    mobile(pages === 1);
    count(cols);
    return { el, pages, cols, unit };
  }
  const display = useCallback((index: number, animate = true) => {
    const { el, unit, pages, cols } = measure();
    const first = Math.max(0, Math.min(index, cols - pages));
    const backwards = first * unit < el.scrollLeft;
    el.scrollLeft = first * unit;
    go(first);
    if (animate) {
      sound(true);
      turnLeaf(book.current, backwards);
    }
  }, []);
  useLayoutEffect(() => {
    const el = editor.current!;
    turnLeaf(book.current);
    read(el, original, legacy.current!);
    const observer = new ResizeObserver(() => {
      const { unit } = measure();
      display(Math.round(el.scrollLeft / unit), false);
    });
    observer.observe(el);
    let live = true;
    document.fonts.ready.then(() => {
      if (live) measure();
    });
    function track() {
      const sel = window.getSelection();
      if (!sel?.rangeCount || !el.contains(sel.anchorNode) || !el.contains(sel.focusNode)) return;
      const range = sel.getRangeAt(0);
      selection.current = range.cloneRange();
      if (!range.collapsed) return;
      const { pages, unit } = measure();
      const rect = range.getBoundingClientRect();
      if (!rect.height) return;
      const index = Math.floor((rect.left - el.getBoundingClientRect().left + el.scrollLeft + 2) / unit);
      const start = Math.round(el.scrollLeft / unit);
      if (index < start || index >= start + pages || Math.abs(el.scrollLeft - start * unit) > 1)
        display(index < start ? index : index - pages + 1, false);
      else go(start);
    }
    document.addEventListener("selectionchange", track);
    return () => {
      live = false;
      observer.disconnect();
      document.removeEventListener("selectionchange", track);
    };
  }, [display, original]);
  useLayoutEffect(() => {
    const el = editor.current!;
    const { unit } = measure();
    let live = true;
    const style = getComputedStyle(el);
    document.fonts
      .load(style.fontSize + " " + style.fontFamily, "Anotação")
      .then(() => {
        if (live) display(Math.round(el.scrollLeft / unit), false);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [handwriting.font, handwriting.size, display]);
  function persist() {
    const body = write(editor.current!);
    if (body.length > 100000) {
      read(editor.current!, entry.body, legacy.current!);
      selection.current = null;
      display(0, false);
      warn("Não há espaço suficiente. A última alteração foi desfeita.");
      return;
    }
    warn("");
    update({ ...entry, body });
    measure();
  }
  function restore() {
    const el = editor.current!,
      sel = window.getSelection()!;
    el.focus({ preventScroll: true });
    if (selection.current && el.contains(selection.current.startContainer)) {
      sel.removeAllRanges();
      sel.addRange(selection.current);
    } else {
      sel.selectAllChildren(el);
      sel.collapseToEnd();
    }
  }
  function command(op: string, value?: string) {
    restore();
    document.execCommand(op, false, value);
  }
  function nextPage() {
    const { el, cols, unit } = measure();
    el.focus({ preventScroll: true });
    if (!el.childNodes.length) {
      const blank = document.createElement("div");
      blank.append(document.createElement("br"));
      el.append(blank);
    }
    const space = document.createElement("div");
    space.append(document.createElement("br"));
    el.append(pageBreak(), space);
    const sel = window.getSelection()!;
    sel.collapse(space, 0);
    persist();
    display(Math.max(cols - 1, Math.round(el.scrollLeft / unit)));
  }

  return (
    <>
      <div className="diary-tools">
        <select
          aria-label="Categoria da anotação"
          value={entry.category}
          disabled={preview || disabled}
          onChange={(e) => update({ ...entry, category: e.target.value })}
        >
          <option value="">Sem categoria</option>
          {groups.map((g) => (
            <option key={g.name}>{g.name}</option>
          ))}
        </select>
        {pen}
        {tools.map(([name, op, Icon]) => (
          <button
            key={name}
            title={name}
            aria-label={name}
            disabled={disabled || preview}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => command(op)}
          >
            <Icon />
          </button>
        ))}
        <input
          hidden
          ref={upload}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            wait(true);
            try {
              const src = await illustration(file);
              if (!editor.current) return;
              if (!src.startsWith("data:image/webp;") || write(editor.current).length + src.length > 99800)
                throw Error();
              command("insertImage", src);
            } catch {
              warn("Escolha uma imagem JPG, PNG ou WebP menor para caber nesta anotação.");
            } finally {
              wait(false);
            }
          }}
        />
        <button
          title="Inserir imagem"
          aria-label="Inserir imagem"
          disabled={loading || disabled || preview}
          onClick={() => upload.current?.click()}
        >
          <ImagePlus />
        </button>
        <button
          title="Favoritar"
          aria-label="Favoritar"
          aria-pressed={entry.pinned}
          disabled={disabled}
          onClick={() => update({ ...entry, pinned: !entry.pinned })}
        >
          <Star fill={entry.pinned ? "currentColor" : "none"} />
        </button>
        <button
          aria-label={preview ? "Escrever" : "Visualizar"}
          title={preview ? "Escrever" : "Visualizar"}
          onClick={toggle}
        >
          {preview ? <PenLine /> : <BookOpen />}
        </button>
        <button aria-label="Excluir anotação" title="Excluir anotação" disabled={busy || loading} onClick={remove}>
          <Trash2 />
        </button>
      </div>
      <div className="diary-book" ref={book}>
        <span aria-hidden className="diary-leaf" />
        <div hidden ref={legacy}>
          {!original.startsWith("VM-DIARY:1:") && <Preview body={original} />}
        </div>
        <input
          aria-label="Título da anotação"
          placeholder="Sem título"
          readOnly={preview || disabled}
          maxLength={160}
          value={entry.title}
          onChange={(e) => {
            sound();
            update({ ...entry, title: e.target.value });
          }}
        />
        <time>{new Date(entry.created_at).toLocaleDateString("pt-BR", { dateStyle: "long" })}</time>
        <div className="diary-lines" aria-hidden />
        <div
          className="diary-ink"
          ref={editor}
          role="textbox"
          aria-label="Texto da anotação"
          aria-multiline
          aria-readonly={preview}
          contentEditable={!preview && !disabled}
          suppressContentEditableWarning
          spellCheck
          lang="pt-BR"
          onInput={(e) => {
            if ((e.nativeEvent as InputEvent).inputType === "insertText") sound();
            persist();
          }}
          onDrop={(e) => e.preventDefault()}
          onPaste={(e) => {
            e.preventDefault();
            if (!preview && !disabled)
              document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
          }}
          onMouseDown={(e) => {
            if (single || preview || disabled) return;
            const { el, unit } = measure();
            if (e.clientX - el.getBoundingClientRect().left < unit) return;
            const range = document.createRange();
            range.selectNodeContents(el);
            if (
              !Array.from(range.getClientRects()).some(
                (rect) => rect.left >= el.getBoundingClientRect().left + unit - 2,
              )
            ) {
              e.preventDefault();
              nextPage();
            }
          }}
        />
      </div>
      <div className="diary-turn">
        <button aria-label="Página anterior" disabled={!page} onClick={() => display(page - (single ? 1 : 2))}>
          <ChevronLeft />
        </button>
        <span>
          {page + 1}
          {single ? "" : " – " + (page + 2)} de {total}
        </span>
        <button
          aria-label="Próxima página"
          disabled={page + (single ? 1 : 2) >= total}
          onClick={() => display(page + (single ? 1 : 2))}
        >
          <ChevronRight />
        </button>
      </div>
      {error && (
        <small role="alert">
          {error}
          <button onClick={() => warn("")}>×</button>
        </small>
      )}
    </>
  );
}
