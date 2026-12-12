import { FeatureImage } from "@/components/vermillion/feature-image";
import type { LocationDetail } from "@/lib/locations";

/**
 * Ficha de um local: capa + galeria, fatos (localização, horário, acesso…),
 * citação e descrição. Mesma peça no Códice e no Conselho.
 */
export function LocationSheet({ location, children }: { location: LocationDetail; children?: React.ReactNode }) {
  return (
    <div className="grid gap-10 md:grid-cols-[minmax(0,380px)_1fr] md:gap-14">
      <div className="space-y-3 md:sticky md:top-24 md:self-start">
        {location.coverUrl ? (
          <a href={location.coverUrl} target="_blank" rel="noreferrer" aria-label={`Abrir a imagem de ${location.name}`}>
            <FeatureImage src={location.coverUrl} ratio="4 / 3" frame={false} monogram={location.name.charAt(0)} />
          </a>
        ) : (
          <FeatureImage src="" ratio="4 / 3" frame={false} monogram={location.name.replace(/^The\s+/i, "").charAt(0)} />
        )}
        {location.galleryUrls.length > 0 ? (
          <ul className="grid grid-cols-4 gap-2">
            {location.galleryUrls.map((url, i) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noreferrer" aria-label={`Abrir imagem ${i + 2} de ${location.name}`}>
                  <FeatureImage src={url} ratio="1 / 1" frame={false} className="shadow-none" />
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="min-w-0">
        {children}
        {location.facts.length > 0 ? (
          <dl className="mt-8 grid gap-px overflow-hidden rounded-sm border border-border/60 bg-border/60 sm:grid-cols-2 sm:[&>div:last-child:nth-child(odd)]:col-span-2">
            {location.facts.map((f, i) => (
              <div key={`${f.label}-${i}`} className={`bg-background/90 px-5 py-4 ${f.value.length > 90 ? "sm:col-span-2" : ""}`}>
                <dt className="marginalia">{f.label}</dt>
                <dd className="mt-2 text-sm text-pretty text-foreground">{f.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {location.quote ? (
          <blockquote className="mt-10 font-display text-2xl leading-snug text-ink-ivory italic md:text-[1.7rem]">“{location.quote}”</blockquote>
        ) : null}

        {location.summary ? <p className="mt-10 max-w-[68ch] whitespace-pre-line text-pretty text-lg leading-relaxed text-foreground">{location.summary}</p> : null}
      </div>
    </div>
  );
}
