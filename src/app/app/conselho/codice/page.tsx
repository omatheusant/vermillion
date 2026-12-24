import Link from "next/link";
import { admin } from "@/lib/night-server";
import { categories, type Category } from "@/lib/codex-images";
import { catalog, history } from "@/lib/codex-images-server";
import { ImageManager } from "./manager";
import "./manager.css";

export default async function CodexSettings({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  await admin();
  const { aba } = await searchParams;
  const category = aba && Object.hasOwn(categories, aba) ? aba as Category : "clas";
  const [entries, revisions] = await Promise.all([catalog(category), history(category)]);
  const previews = category === "condenados" ? entries.map(entry => entry.src
    ? { ...entry, src: "/app/conselho/codice/retrato/" + entry.id } : entry) : entries;
  return (
    <section className="council-tool panel silver-frame stack codex-manager">
      <h1>Gerenciamento do Códice</h1>
      <p>As alterações aparecem apenas no Códice. A imagem original permanece disponível para restauração.</p>
      <nav aria-label="Imagens do Códice">
        {Object.entries(categories).map(([id, label]) => (
          <Link href={"/app/conselho/codice?aba=" + id} key={id} aria-current={category === id ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
      {revisions ? <ImageManager key={category} category={category} entries={previews} revisions={revisions} />
        : <p role="alert">Histórico indisponível. Verifique a conexão e a migração de imagens do Códice.</p>}
    </section>
  );
}
