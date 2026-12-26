"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen } from "lucide-react";
import type { LibraryDocument } from "@/lib/library";

function Cover({ book }: { book: LibraryDocument }) {
  const [failed, setFailed] = useState(false);
  if (book.coverUrl && !failed) {
    // eslint-disable-next-line @next/next/no-img-element -- URL assinada e temporária
    return <img alt="" loading="lazy" src={book.coverUrl} onError={() => setFailed(true)} />;
  }
  return (
    <span className="acervo-binding" aria-hidden="true">
      <span>Vermillion</span>
      <strong>{book.title}</strong>
      <BookOpen size={22} strokeWidth={1.25} />
    </span>
  );
}

export function LibraryShelf({ books }: { books: LibraryDocument[] }) {
  if (!books.length) return <p className="acervo-empty">Ainda não há livros no Acervo.</p>;

  return (
    <ul className="acervo-shelf" aria-label="Livros do Acervo">
      {books.map(book => (
        <li key={book.id}>
          <Link href={`/app/acervo/${book.slug}`} prefetch={false} className="acervo-volume">
            <span className="acervo-slot">
              <span className="acervo-book"><Cover key={book.coverUrl} book={book} /></span>
            </span>
            <span className="acervo-title">{book.title}</span>
            {book.subtitle && <span className="acervo-subtitle">{book.subtitle}</span>}
            {book.pageCount != null && <span className="acervo-pages">{book.pageCount} {book.pageCount === 1 ? "página" : "páginas"}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
