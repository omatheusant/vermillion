"use client";

import { useId, useState } from "react";
import { ArrowUpRight, ChevronDown, Music2 } from "lucide-react";
import { spotifyTrackUrl, trackPattern } from "@/lib/darkgram-spotify";

export function ProfileMusic({ trackId, title, preview = false }: { trackId: string; title?: string; preview?: boolean }) {
  const [open, setOpen] = useState(preview);
  const panelId = useId();
  if (!trackPattern.test(trackId)) return null;
  const label = title || "Música do perfil";
  return (
    <div className="mt-1 max-w-xs text-xs text-ink-muted">
      <div className="flex items-center">
        <button type="button" aria-expanded={open} aria-controls={panelId}
          aria-label={`${open ? "Fechar" : "Abrir"} player do Spotify · ${label}`}
          onClick={() => setOpen(!open)}
          className="flex min-h-9 min-w-0 items-center gap-1.5 hover:text-foreground focus-visible:underline">
          <Music2 aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="truncate">{label}</span>
          <ChevronDown aria-hidden="true" className={`size-3 shrink-0 ${open ? "rotate-180" : ""}`} />
        </button>
        <a href={spotifyTrackUrl(trackId)} target="_blank" rel="noopener noreferrer"
          title="Abrir no Spotify" aria-label="Abrir no Spotify em nova aba"
          className="grid size-9 shrink-0 place-items-center hover:text-foreground">
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </a>
      </div>
      <div id={panelId} hidden={!open}>
        {open ? (
          <iframe
            title={`${label} no Spotify`}
            src={`https://open.spotify.com/embed/track/${trackId}?theme=0`}
            className="block w-full rounded-xl border-0"
            height={80}
            allow="encrypted-media; fullscreen; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : null}
      </div>
    </div>
  );
}
