"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Crown, Moon, Orbit } from "lucide-react";
import { LIBRARY_CATEGORIES, type LibraryCategorySlug } from "@/lib/library-categories";
import type { LibraryDocument } from "@/lib/library";

type Book = Pick<LibraryDocument, "slug" | "title" | "subtitle" | "description" | "coverUrl" | "pageCount">;
type Section = { theme: LibraryCategorySlug; books: Book[] };

function Bindings({ count }: { count?: number }) {
  return (
    <div className="acervo-bindings" style={count ? { left: count * 100 + "%" } : undefined} aria-hidden="true">
      {[Moon, Crown, Orbit, Moon, Crown].map((Icon, i) => <span key={i}><Icon /></span>)}
    </div>
  );
}

function Cover({ book, theme }: { book?: Book; theme: LibraryCategorySlug }) {
  const [failed, setFailed] = useState(false);
  const { icon: Icon, label } = LIBRARY_CATEGORIES[theme];
  if (book?.coverUrl && !failed) {
    // eslint-disable-next-line @next/next/no-img-element -- URL assinada temporária do Storage
    return <img loading="lazy" alt="" src={book.coverUrl} onError={() => setFailed(true)} />;
  }
  return (
    <>
      <span className="acervo-brand" aria-hidden="true">Vermillion</span>
      <span className="acervo-lettering">{book?.title ?? label}</span>
      <Icon aria-hidden="true" />
      <span className="acervo-crest" aria-hidden="true" />
    </>
  );
}

export function LibraryShelf({ sections }: { sections: Section[] }) {
  // Uma capa de categoria mantém o tema acessível mesmo antes do primeiro upload.
  const entries = sections.flatMap(({ theme, books }) =>
    (books.length ? books : [undefined]).map((book) => ({ theme, book }))
  );
  const [selected, setSelected] = useState(0);
  const touch = useRef<React.Touch | null>(null);
  const covers = useRef<(HTMLButtonElement | null)[]>([]);
  const index = Math.min(selected, entries.length - 1);
  const { book, theme } = entries[index];
  const { label, description, icon: Icon } = LIBRARY_CATEGORIES[theme];

  function move(step: number, focus = false) {
    const next = (index + step + entries.length) % entries.length;
    setSelected(next);
    if (focus) covers.current[next]?.focus({ preventScroll: true });
  }

  return (
    <section aria-label="Estante do Acervo" aria-roledescription="carrossel"
      onKeyDown={(event) => {
        if (event.altKey || event.metaKey || event.ctrlKey) return;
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
              onClick={() => setSelected(entries.findIndex((item) => item.theme === key))}>
              <Symbol aria-hidden="true" />{label}
            </button>
          );
        })}
      </div>
      <div className="acervo-stage">
        <button className="acervo-back" aria-label="Anterior" onClick={() => move(-1)}><ChevronLeft /></button>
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
          <div className="acervo-row" style={{ "--position": index === entries.length - 1 ? 2 : Math.min(index, 1), transform: `translateX(${-100 * index}%)` } as React.CSSProperties}>
            <Bindings />
            {entries.map(({ theme: key, book: volume }, i) => (
              <button className="acervo-book" key={key + ":" + (volume?.slug ?? "")}
                aria-label={volume?.title ?? LIBRARY_CATEGORIES[key].label}
                aria-pressed={i === index} tabIndex={i === index ? 0 : -1}
                ref={(node) => { covers.current[i] = node; }}
                onClick={() => setSelected(i)}>
                <Cover book={volume} theme={key} />
              </button>
            ))}
            <Bindings count={entries.length} />
          </div>
        </div>
        <button className="acervo-next" aria-label="Próximo" onClick={() => move(1)}><ChevronRight /></button>
      </div>
      <div className="acervo-dots" role="group" aria-label="Posições na estante">
        {entries.length > 9 ? <span>{index + 1} / {entries.length}</span> :
          entries.map(({ theme: key, book: volume }, i) => (
            <button key={i} aria-label={`Selecionar ${volume?.title ?? LIBRARY_CATEGORIES[key].label}`}
              aria-pressed={i === index} onClick={() => setSelected(i)} />
          ))}
      </div>
      <div className="acervo-inner acervo-info" aria-live="polite" aria-atomic="true">
        <div className="acervo-summary">
          <Icon aria-hidden="true" />
          <div><h2>{label}</h2><p>{description}</p></div>
        </div>
        {book ? (
          <div className="acervo-detail">
            <div>
              <h3>{book.title}</h3>
              {book.subtitle && <p>{book.subtitle}</p>}
              {book.description && <p>{book.description}</p>}
              {book.pageCount != null && <p>{book.pageCount} pág.</p>}
            </div>
            <Link href={`/app/acervo/${book.slug}`}><BookOpen size={18} />Ler volume</Link>
          </div>
        ) : (
          <p className="acervo-empty"><BookOpen aria-hidden="true" />Nenhum volume nesta prateleira ainda — em breve.</p>
        )}
      </div>
    </section>
  );
}
