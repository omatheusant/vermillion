import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LibraryDocument } from "@/lib/library";

/**
 * Uma "prateleira" do Acervo: cabeçalho da categoria + livros lado a
 * lado apoiados numa tábua, estante de biblioteca aristocrática em vez
 * de uma lista de cards genérica (docs/DESIGN_SYSTEM.md).
 */
export function LibraryShelf({
  label,
  description,
  icon: Icon,
  documents,
}: {
  label: string;
  description: string;
  icon: LucideIcon;
  documents: LibraryDocument[];
}) {
  return (
    <section>
      <div className="flex items-center gap-3">
        <Icon className="size-5 text-ornament-gold" aria-hidden="true" />
        <div>
          <h2 className="font-display text-xl text-foreground">{label}</h2>
          <p className="text-xs text-ink-muted">{description}</p>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto pb-1">
        <div className="flex min-h-[260px] items-end gap-5 border-b-2 border-ornament-gold/40 pb-4 shadow-[0_12px_20px_-14px_rgba(0,0,0,0.7)]">
          {documents.length === 0 ? (
            <p className="pb-6 text-sm text-ink-muted">Nenhum volume nesta prateleira ainda — em breve.</p>
          ) : (
            documents.map((doc) => <BookSpine key={doc.slug} document={doc} />)
          )}
        </div>
      </div>
    </section>
  );
}

function BookSpine({ document }: { document: LibraryDocument }) {
  if (document.coverUrl) {
    return (
      <Link
        href={`/app/acervo/${document.slug}`}
        className="hover-lift-glow block h-[250px] w-[168px] shrink-0 overflow-hidden rounded-sm shadow-[0_10px_24px_-12px_rgba(0,0,0,0.8)]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- capa vira URL assinada quando migrar para Storage, não compensa next/image */}
        <img src={document.coverUrl} alt={document.title} className="size-full object-cover" />
      </Link>
    );
  }

  return (
    <Link
      href={`/app/acervo/${document.slug}`}
      className={cn(
        "hover-lift-glow group relative flex h-[250px] w-[168px] shrink-0 flex-col justify-between",
        "rounded-sm border border-ornament-gold/50 bg-gradient-to-b from-surface-wine to-background px-4 py-5",
        "shadow-[inset_0_1px_0_0_rgba(230,221,209,0.08),0_10px_24px_-12px_rgba(0,0,0,0.8)]"
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-3 left-3 w-px bg-ornament-gold/30 transition-colors group-hover:bg-ornament-gold/60"
      />
      <h3 className="pl-2 font-display text-base leading-tight text-foreground line-clamp-6">
        {document.title}
      </h3>
      <p className="pl-2 font-badge text-xs uppercase tracking-[0.1em] text-ink-muted">
        {document.pageCount} pág.
      </p>
    </Link>
  );
}
