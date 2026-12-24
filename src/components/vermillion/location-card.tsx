import { managed } from "@/lib/codex-images";
import Image from "next/image";
import { OrnateFrame } from "./ornate-frame";
import Link from "next/link";
import { EyeOff } from "lucide-react";
import { FeatureImage } from "@/components/vermillion/feature-image";
import type { LocationCard as LocationCardData } from "@/lib/locations";

export function LocationSlide({ location, href }: { location: LocationCardData; href: string }) {
  const description = location.typeLabel || location.area || location.summary?.slice(0, 180);
  return (
    <Link href={href} className="location-view" prefetch={false}>
      <div className="location-cover">
        {location.coverUrl ? (
          <Image src={location.coverUrl} unoptimized={managed(location.coverUrl)} alt="" fill quality={85} sizes="(max-width: 768px) 100vw, 50vw" />
        ) : (
          <span aria-hidden>{location.name.charAt(0)}</span>
        )}
        <OrnateFrame size="sm" />
      </div>
      <div className="location-caption">
        <span>{location.name}</span>
        {description && <p>{description}</p>}
      </div>
    </Link>
  );
}

/** No Conselho: imagem 4:3, tipo como selo, nome numa linha. Todos com a mesma altura. */
export function LocationCard({ location, href, showStatus = false }: { location: LocationCardData; href: string; showStatus?: boolean }) {

  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-sm border border-border/70 bg-background/70 backdrop-blur-md transition-[border-color,transform] duration-300 [transition-timing-function:var(--ease-out)] hover:-translate-y-0.5 hover:border-ornament-gold/50"
    >
      <div className="relative">
        <FeatureImage
          src={location.coverUrl ?? ""}
          ratio="4 / 3"
          monogram={location.name.replace(/^The\s+/i, "").charAt(0)}
          frame={false}
          className="rounded-none border-0 shadow-none"
        />
        {showStatus && location.status === "draft" ? (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-sm border border-accent-crimson-bright/50 bg-background/85 px-2 py-1 font-badge text-[0.6rem] uppercase tracking-[0.1em] text-accent-crimson-bright backdrop-blur-sm">
            <EyeOff className="size-3" aria-hidden="true" />
            Rascunho
          </span>
        ) : null}
      </div>
      <div className="border-t border-border/60 px-4 py-3">
        <p title={location.name} className="truncate font-display text-lg leading-snug text-foreground">
          {location.name}
        </p>
        <p title={location.typeLabel ?? undefined} className="mt-0.5 min-h-[1lh] truncate text-xs leading-relaxed text-ink-muted">
          {location.typeLabel}
        </p>
      </div>
    </Link>
  );
}
