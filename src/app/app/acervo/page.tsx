import { Cinzel } from "next/font/google";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { APP_NAV } from "@/lib/site-nav";
import { LibraryShelf } from "@/components/vermillion/library-shelf";
import { AccountActions } from "@/components/vermillion/auth/account-actions";
import { requireUser } from "@/lib/characters";
import { listLibraryDocuments } from "@/lib/library";
import "./acervo.css";

const cinzel = Cinzel({ subsets: ["latin"], variable: "--acervo-title" });

export const metadata = {
  title: "O Acervo",
  description: "Biblioteca de guias e materiais da crônica Vermillion.",
};

export default async function AcervoPage() {
  const { supabase } = await requireUser();
  const documents = await listLibraryDocuments(supabase);
  return (
    <GothicShell dashboard navItems={APP_NAV} homeHref="/app" actions={<AccountActions />}>
      <div className={`acervo ${cinzel.variable}`}>
        <header className="acervo-inner">
          <h1>O Acervo</h1>
          <p>{documents.length === 1 ? "1 volume" : documents.length + " volumes"} · Leitura online e download em PDF</p>
        </header>
        <LibraryShelf books={documents} />
      </div>
    </GothicShell>
  );
}
