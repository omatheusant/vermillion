import Link from "next/link";
import { APP_NAV } from "@/lib/site-nav";
import { notFound } from "next/navigation";
import { AltarAtmosphere } from "@/components/vermillion/altar-atmosphere";
import "./reader.css";
import { ArrowLeft, Download } from "lucide-react";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { AccountActions } from "@/components/vermillion/auth/account-actions";
import { PdfReader } from "@/components/vermillion/pdf-reader-loader";
import { requireUser } from "@/lib/characters";
import { getLibraryDocument } from "@/lib/library";
import { LIBRARY_CATEGORIES } from "@/lib/library-categories";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { supabase } = await requireUser();
  const doc = await getLibraryDocument(supabase, slug);
  return { title: doc?.title ?? "O Acervo" };
}

export default async function AcervoDocumentoPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ pagina?: string | string[] }>;
}) {
  const { pagina } = await searchParams;
  const page = typeof pagina === "string" ? Number(pagina) : 1;
  const initialPage = Number.isSafeInteger(page) && page > 0 ? page : 1;
  const { supabase } = await requireUser();
  const { slug } = await params;
  const doc = await getLibraryDocument(supabase, slug);
  if (!doc) notFound();

  const categoryLabels = doc.categories.map((slug) => LIBRARY_CATEGORIES[slug].label);

  return (
    <GothicShell dashboard navItems={APP_NAV} homeHref="/app" actions={<AccountActions />}>
      <AltarAtmosphere />
      <article className="volume-reader">
        <div className="reader-width">
          <Link href="/app/acervo" className="reader-back">
            <ArrowLeft size={16} aria-hidden="true" /> O Acervo
          </Link>
          <header>
            <div>
              <p className="reader-category">{categoryLabels.join(" · ")}</p>
              <h1>{doc.title}</h1>
              {doc.subtitle && <p>{doc.subtitle}</p>}
              {doc.description && <p className="reader-description">{doc.description}</p>}
            </div>
            <a href={doc.downloadUrl} download={doc.downloadName} className="reader-download">
              <Download size={18} aria-hidden="true" /> Baixar PDF
            </a>
          </header>
        </div>
        <PdfReader key={slug + ":" + initialPage} initialPage={initialPage} fileUrl={doc.fileUrl} downloadUrl={doc.downloadUrl} downloadName={doc.downloadName} />
      </article>
    </GothicShell>
  );
}
