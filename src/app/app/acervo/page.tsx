import { Cinzel } from "next/font/google";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { APP_NAV } from "@/lib/site-nav";
import { LibraryShelf } from "@/components/vermillion/library-shelf";
import { AccountActions } from "@/components/vermillion/auth/account-actions";
import { requireUser } from "@/lib/characters";
import { getLibraryDocumentsByCategory, listLibraryDocuments } from "@/lib/library";
import { LIBRARY_CATEGORIES, type LibraryCategorySlug } from "@/lib/library-categories";
import "./acervo.css";

const cinzel = Cinzel({ subsets: ["latin"], variable: "--acervo-title" });

export const metadata = {
  title: "O Acervo",
  description: "Documentos e tutoriais da crônica Vermillion, organizados por categoria.",
};

export default async function AcervoPage() {
  const { supabase } = await requireUser();
  const documents = await listLibraryDocuments(supabase);
  const themes = Object.keys(LIBRARY_CATEGORIES) as LibraryCategorySlug[];
  const sections = themes.map((theme) => ({
    theme,
    books: getLibraryDocumentsByCategory(documents, theme).map(
      ({ slug, title, subtitle, description, coverUrl, pageCount }) =>
        ({ slug, title, subtitle, description, coverUrl, pageCount })
    ),
  }));

  return (
    <GothicShell dashboard navItems={APP_NAV} homeHref="/app" actions={<AccountActions />}>
      <div className={`acervo ${cinzel.variable}`}>
        <header className="acervo-inner">
          <h1>O Acervo</h1>
          <p>Guias e materiais de apoio autorais do Vermillion, organizados por tema — leia direto aqui ou baixe o PDF.</p>
          <div className="acervo-rule" aria-hidden="true"><span /></div>
        </header>
        <LibraryShelf sections={sections} />
      </div>
    </GothicShell>
  );
}
