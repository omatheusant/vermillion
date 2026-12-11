import Link from "next/link";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { AccountActions } from "@/components/vermillion/auth/account-actions";
import { PdfReader } from "@/components/vermillion/pdf-reader-loader";
import { requireUser } from "@/lib/characters";
import { getLibraryDocument } from "@/lib/library";
import { LIBRARY_CATEGORIES } from "@/lib/library-categories";

const NAV_ITEMS = [{ label: "O Acervo", href: "/app/acervo" }];

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { supabase } = await requireUser();
  const doc = await getLibraryDocument(supabase, slug);
  return { title: doc?.title ?? "O Acervo" };
}

export default async function AcervoDocumentoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { supabase } = await requireUser();
  const { slug } = await params;
  const doc = await getLibraryDocument(supabase, slug);
  if (!doc) notFound();

  const categoryLabels = doc.categories.map((slug) => LIBRARY_CATEGORIES[slug].label);

  return (
    <GothicShell navItems={NAV_ITEMS} actions={<AccountActions />}>
      <div className="mx-auto max-w-4xl px-6 py-10">
        <Link href="/app/acervo" className="text-xs text-ink-muted hover:text-foreground">
          ← O Acervo
        </Link>

        <header className="mt-4 mb-6 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-badge text-xs uppercase tracking-[0.2em] text-ornament-gold">
              {categoryLabels.join(" · ")}
            </p>
            <h1 className="mt-1 font-display text-3xl text-foreground">{doc.title}</h1>
            {doc.subtitle ? <p className="mt-1 text-sm text-ink-muted">{doc.subtitle}</p> : null}
          </div>
          <a
            href={doc.downloadUrl}
            download={doc.downloadName}
            className="flex shrink-0 items-center gap-1.5 self-start rounded-sm border border-ornament-gold/50 px-3 py-1.5 font-badge text-xs uppercase tracking-[0.1em] text-ornament-gold transition-colors hover:bg-ornament-gold/10"
          >
            <Download className="size-3.5" />
            Baixar PDF
          </a>
        </header>

        <PdfReader fileUrl={doc.fileUrl} downloadUrl={doc.downloadUrl} downloadName={doc.downloadName} />
      </div>
    </GothicShell>
  );
}
