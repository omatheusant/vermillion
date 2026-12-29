"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { BookOpen } from "lucide-react";
import type { LibraryDocument } from "@/lib/library";

function Cover({ book }: { book: LibraryDocument }) {
  const [failed, setFailed] = useState(false);
  if (book.coverUrl && !failed) {
    // eslint-disable-next-line @next/next/no-img-element -- URL assinada e temporária
    return <img alt="" draggable={false} src={book.coverUrl} onError={() => setFailed(true)} />;
  }
  return (
    <span className="acervo-binding" aria-hidden="true">
      <span>Vermillion</span>
      <strong>{book.title}</strong>
      <BookOpen size={22} strokeWidth={1.25} />
    </span>
  );
}

const wrap = (position: number, count: number) => ((position % count) + count) % count;

function Arrow({ step, move }: { step: number; move: (step: number) => void }) {
  const back = step < 0;
  return (
    <button type="button" className={`acervo-arrow ${back ? "acervo-prev" : "acervo-next"}`}
      aria-label={back ? "Livro anterior" : "Próximo livro"} onClick={() => move(step)}>
      <svg aria-hidden="true" viewBox="0 0 32 56" fill="none">
        <path d="M29 2 14 23 5 28l9 5 15 21L2 28Z" fill="#746960" stroke="#e5dcd2" />
        <path d="M29 2 11 28 2 28Z" fill="#fff8ed" />
        <path d="M29 54 11 28 2 28Z" fill="#c4b6ab" />
        <path d="m11 28 18 26M11 28 29 2" stroke="#665951" />
        <path d="m4 28 4-3 4 3-4 3Z" fill="currentColor" stroke="#f1e5da" />
      </svg>
    </button>
  );
}

export function LibraryShelf({ books }: { books: LibraryDocument[] }) {
  const count = books.length;
  const [position, setPosition] = useState(count >= 3 ? 1 : 0);
  const selected = count ? wrap(position, count) : 0;
  const activeLink = useRef<HTMLAnchorElement>(null);
  const focusAfterMove = useRef(false);
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    if (focusAfterMove.current) {
      activeLink.current?.focus({ preventScroll: true });
      focusAfterMove.current = false;
    }
  }, [position]);

  if (!count) return <p className="acervo-empty">Ainda não há livros no Acervo.</p>;

  function move(step: number, focus = false) {
    if (!step || count < 2) return;
    focusAfterMove.current = focus;
    setPosition(current => current + step);
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    suppressClick.current = false;
    gesture.current = event.isPrimary && event.button === 0 && count > 1
      ? { id: event.pointerId, x: event.clientX, y: event.clientY }
      : null;
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    const origin = gesture.current;
    if (!origin || origin.id !== event.pointerId) return;
    gesture.current = null;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    if (Math.abs(dx) < 32 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
    suppressClick.current = true;
    move(dx < 0 ? 1 : -1);
  }

  // As posições externas preparam a próxima capa sem repetir volumes visíveis.
  const offsets = count === 1 ? [0] : count === 2 ? [-selected, 1 - selected] : [-2, -1, 0, 1, 2];
  return (
    <section className="acervo-carousel" aria-label="Livros do Acervo" aria-roledescription="carrossel"
      onKeyDown={event => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        move(event.key === "ArrowRight" ? 1 : -1, true);
      }}>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {selected + 1} de {count} · {books[selected].title}
      </p>
      {count > 1 && <Arrow step={-1} move={move} />}
      <div className="acervo-shelf" onPointerDown={start} onPointerUp={end}
        onPointerCancel={() => { gesture.current = null; }}
        onClickCapture={event => {
          if (!suppressClick.current || !event.detail) return;
          event.preventDefault();
          event.stopPropagation();
          suppressClick.current = false;
        }}>
        {offsets.map(offset => {
          const book = books[wrap(position + offset, count)];
          const hidden = Math.abs(offset) > 1;
          // Índices contínuos preservam o sentido do deslize na passagem do último ao primeiro.
          const key = count <= 2 ? book.id : position + offset;
          return (
            <div key={key} data-offset={offset} className="acervo-volume" aria-hidden={hidden} inert={hidden}>
              <span className="acervo-slot">
                <span className="acervo-book"><Cover key={book.coverUrl ?? book.id} book={book} /></span>
              </span>
              <span className="acervo-caption">
                <span className="acervo-title">{book.title}</span>
                {book.subtitle && <span className="acervo-subtitle">{book.subtitle}</span>}
                {book.pageCount != null && <span className="acervo-pages">{book.pageCount} {book.pageCount === 1 ? "página" : "páginas"}</span>}
              </span>
              {!hidden && (offset === 0
                ? <Link href={`/app/acervo/${book.slug}`} prefetch={false} ref={activeLink} draggable={false}
                    className="acervo-hit" aria-label={`Ler ${book.title}`} />
                : <button type="button" className="acervo-hit" aria-label={`Selecionar ${book.title}`}
                    onClick={event => move(offset, event.detail === 0)} />)}
            </div>
          );
        })}
      </div>
      {count > 1 && <Arrow step={1} move={move} />}
      {count > 1 && count <= 12 && (
        <div className="acervo-dots" role="group" aria-label="Escolher volume">
          {books.map((book, index) => {
            const distance = wrap(index - selected, count);
            return (
              <button type="button" key={book.id} aria-label={`Volume ${index + 1} · ${book.title}`}
                aria-pressed={index === selected}
                onClick={() => move(distance > count / 2 ? distance - count : distance)} />
            );
          })}
        </div>
      )}
      {count > 12 && <p className="acervo-counter">{selected + 1} / {count}</p>}
    </section>
  );
}
