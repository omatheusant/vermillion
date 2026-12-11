import { GothicShell } from "@/components/vermillion/gothic-shell";
import { APP_NAV } from "@/lib/site-nav";
import { PageHeader } from "@/components/vermillion/page-header";
import { LibraryShelf } from "@/components/vermillion/library-shelf";
import { AccountActions } from "@/components/vermillion/auth/account-actions";
import { requireUser } from "@/lib/characters";
import { getLibraryDocumentsByCategory, listLibraryDocuments } from "@/lib/library";
import { LIBRARY_CATEGORIES, type LibraryCategorySlug } from "@/lib/library-categories";

export const metadata = {
  title: "O Acervo",
  description: "Documentos e tutoriais da crônica Vermillion, organizados por categoria.",
};

export default async function AcervoPage() {
  const { supabase } = await requireUser();
  const documents = await listLibraryDocuments(supabase);
  const categorySlugs = Object.keys(LIBRARY_CATEGORIES) as LibraryCategorySlug[];

  return (
    <GothicShell navItems={APP_NAV} homeHref="/app" actions={<AccountActions />}>
      <div className="mx-auto max-w-6xl px-4 pt-16 pb-24 sm:px-6 md:pt-24">
        <PageHeader
          eyebrow="Biblioteca da crônica"
          title="O Acervo"
          description="Guias e materiais de apoio autorais do Vermillion, organizados por tema — leia direto aqui ou baixe o PDF."
        />

        <div className="flex flex-col gap-14">
          {categorySlugs.map((slug) => {
            const category = LIBRARY_CATEGORIES[slug];
            return (
              <LibraryShelf
                key={slug}
                label={category.label}
                description={category.description}
                icon={category.icon}
                documents={getLibraryDocumentsByCategory(documents, slug)}
              />
            );
          })}
        </div>
      </div>
    </GothicShell>
  );
}
