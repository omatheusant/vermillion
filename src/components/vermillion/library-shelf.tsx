"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import { LIBRARY_CATEGORIES, type LibraryCategorySlug } from "@/lib/library-categories";
import type { LibraryDocument } from "@/lib/library";

type Book = Pick<LibraryDocument, "slug" | "title" | "subtitle" | "description" | "coverUrl" | "pageCount">;
type Section = { theme: LibraryCategorySlug; books: Book[] };

const volumeHref = (book: Book) => `/app/acervo/${book.slug}`;

function Cover({ book, theme }: { book: Book; theme: LibraryCategorySlug }) {
  const [failed, setFailed] = useState(false);
  const { icon: Icon } = LIBRARY_CATEGORIES[theme];
  if (book.coverUrl && !failed) {
    // eslint-disable-next-line @next/next/no-img-element -- URL assinada temporária do Storage
    return <img loading="lazy" alt="" src={book.coverUrl} onError={() => setFailed(true)} />;
  }
  return (
    <>
      <span className="acervo-brand" aria-hidden="true">Vermillion</span>
      <span className="acervo-lettering">{book.title}</span>
      <Icon aria-hidden="true" />
      <span className="acervo-crest" aria-hidden="true" />
    </>
  );
}

export function LibraryShelf({ sections }: { sections: Section[] }) {
  const [theme, setTheme] = useState(() =>
    (sections.find((section) => section.books.length) ?? sections[0]).theme
  );
  const books = sections.find((section) => section.theme === theme)?.books ?? [];
  const canMove = books.length > 1;
  const [selected, setSelected] = useState(0);
  const touch = useRef<React.Touch | null>(null);
  const covers = useRef<(HTMLAnchorElement | null)[]>([]);
  const index = Math.max(0, Math.min(selected, books.length - 1));
  const book = books[index];
  const position = books.length < 2 ? 1 : (2 * index) / (books.length - 1);
  const { label, description, icon: Icon } = LIBRARY_CATEGORIES[theme];

  function move(step: number, focus = false) {
    if (!canMove) return;
    const next = (index + step + books.length) % books.length;
    setSelected(next);
    if (focus) covers.current[next]?.focus({ preventScroll: true });
  }

  return (
    <section aria-label="Estante do Acervo" aria-roledescription="carrossel"
      onKeyDown={(event) => {
        if (!canMove || event.altKey || event.metaKey || event.ctrlKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          move(event.key === "ArrowRight" ? 1 : -1, true);
        }
      }}>
      <div className="acervo-inner acervo-themes" role="group" aria-label="Temas">
        {sections.map(({ theme: key }) => {
          const { icon: Symbol, label } = LIBRARY_CATEGORIES[key];
          return (
            <button key={key} aria-pressed={key === theme}
              onClick={() => { setTheme(key); setSelected(0); }}>
              <Symbol aria-hidden="true" />{label}
            </button>
          );
        })}
      </div>
      <div className="acervo-stage">
        {canMove && <button className="acervo-back" aria-label="Anterior" onClick={() => move(-1)}><ChevronLeft /></button>}
        <div className="acervo-window"
          onTouchStart={(e) => { touch.current = e.touches.length === 1 ? e.touches[0] : null; }}
          onTouchCancel={() => { touch.current = null; }}
          onTouchEnd={(e) => {
            if (!touch.current) return;
            const dx = e.changedTouches[0].clientX - touch.current.clientX;
            const dy = e.changedTouches[0].clientY - touch.current.clientY;
            touch.current = null;
            if (Math.abs(dx) > Math.max(36, Math.abs(dy) * 1.4)) move(dx < 0 ? 1 : -1);
          }}>
          <div className="acervo-row" style={{ "--position": books.length === 2 ? 0.5 + index : position, transform: `translateX(${-100 * index}%)` } as React.CSSProperties}>
            {books.map((volume, i) => (
              <Link className="acervo-book" key={volume.slug} href={volumeHref(volume)}
                aria-label={`Ler volume: ${volume.title}`}
                data-selected={i === index} tabIndex={i === index ? 0 : -1}
                ref={(node) => { covers.current[i] = node; }}>
                <Cover key={volume.coverUrl} book={volume} theme={theme} />
                <span aria-hidden="true" className="acervo-hint">Ler volume</span>
              </Link>
            ))}
          </div>
        </div>
        {canMove && <button className="acervo-next" aria-label="Próximo" onClick={() => move(1)}><ChevronRight /></button>}
      </div>
      {canMove && <div className="acervo-dots" role="group" aria-label="Posições na estante">
        {books.length > 9 ? <span>{index + 1} / {books.length}</span> :
          books.map((volume, i) => (
            <button key={i} aria-label={`Selecionar ${volume.title}`}
              aria-pressed={i === index} onClick={() => setSelected(i)} />
          ))}
      </div>}
      <div className="acervo-inner acervo-info" aria-live="polite" aria-atomic="true">
        <div className="acervo-summary">
          <Icon aria-hidden="true" />
          <div><h2>{label}</h2><p>{description}</p></div>
        </div>
        {book ? (
          <div className="acervo-detail">
            <div className="acervo-descriptions">
              {books.map((volume, i) => (
                <div key={volume.slug} aria-hidden={i !== index}>
                  <h3>{volume.title}</h3>
                  {volume.subtitle && <p>{volume.subtitle}</p>}
                  {volume.description && <p>{volume.description}</p>}
                  {volume.pageCount != null && <p>{volume.pageCount} pág.</p>}
                </div>
              ))}
            </div>
            <Link href={volumeHref(book)}><BookOpen size={18} />Ler volume</Link>
          </div>
        ) : (
          <p className="acervo-empty"><BookOpen aria-hidden="true" />Nenhum volume nesta prateleira ainda — em breve.</p>
        )}
      </div>
    </section>
  );
}
