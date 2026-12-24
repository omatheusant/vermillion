import { published } from "@/lib/codex-images-server";
import { illustrated } from "@/lib/codex-images";
import type { Metadata } from "next";
import "../npcs/portraits.css";
import "./locations.css";
import { LocationBrowser } from "@/components/vermillion/location-browser";
import { isLocationCategory } from "@/lib/location-categories";
import { getPublishedLocations } from "@/lib/locations";

export const metadata: Metadata = {
  title: "Locais",
  description: "Ruas, estabelecimentos, casas noturnas e residências da Londres de Vermillion.",
};

/** Só locais publicados. Tudo aqui é sem spoilers: ficha e ambiente. */
export default async function LocaisPage({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const { aba } = await searchParams;
  const [records, resolve] = await Promise.all([getPublishedLocations(), published("locais")]);
  const locations = records.map(record => illustrated(record, resolve));

  return (
    <section className="codex-locations" aria-labelledby="locais-titulo">
      <div className="npc-intro">
        <h2 id="locais-titulo">
          Locais
        </h2>
        <p>
          Os lugares onde a noite acontece: das ruas e casas noturnas às instituições e aos endereços onde cada um
          tenta chamar de lar.
        </p>
      </div>

      {locations.length === 0 ? (
        <div className="rounded-sm border border-dashed border-border/70 px-6 py-20 text-center">
          <p className="font-display text-2xl text-foreground">Nenhum local aberto ainda</p>
          <p className="mx-auto mt-3 max-w-md text-pretty text-sm text-ink-muted">O Conselho ainda não liberou nenhum local para consulta.</p>
        </div>
      ) : (
        <LocationBrowser locations={locations} hrefBase="/codice/locais" initialCategory={aba && isLocationCategory(aba) ? aba : undefined} />
      )}
    </section>
  );
}
