import { GothicShell } from "@/components/vermillion/gothic-shell";
import { LoreDivider } from "@/components/vermillion/lore-divider";
import { LibraryShelf } from "@/components/vermillion/library-shelf";
import { AccountActions } from "@/components/vermillion/auth/account-actions";
import { requireUser } from "@/lib/characters";
import { getLibraryDocumentsByCategory, listLibraryDocuments } from "@/lib/library";
import { LIBRARY_CATEGORIES, type LibraryCategorySlug } from "@/lib/library-categories";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/app" },
  { label: "Meu Grimório", href: "/app/personagens" },
  { label: "O Códice", href: "/codice" },
];

export const metadata = {
  title: "O Acervo",
  description: "Documentos e tutoriais da crônica Vermillion, organizados por categoria.",
};

export default async function AcervoPage() {
  const { supabase } = await requireUser();
  const documents = await listLibraryDocuments(supabase);
  const categorySlugs = Object.keys(LIBRARY_CATEGORIES) as LibraryCategorySlug[];

  return (
    <GothicShell navItems={NAV_ITEMS} actions={<AccountActions />}>
      <div className="mx-auto max-w-5xl px-6 py-12">
        <header className="mb-8 text-center">
          <p className="font-badge text-xs uppercase tracking-[0.2em] text-ink-muted">Biblioteca da crônica</p>
          <h1 className="mt-2 font-display text-4xl text-foreground">O Acervo</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-ink-muted">
            Guias e materiais de apoio autorais do Vermillion, organizados por tema — leia direto aqui ou baixe o PDF.
          </p>
        </header>
        <LoreDivider className="mb-12" />

        <div className="flex flex-col gap-10">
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
