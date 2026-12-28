import { ArrowUpRight, Music2 } from "lucide-react";
import { spotifyTrackUrl, trackPattern } from "@/lib/darkgram-spotify";

export function ProfileMusic({ trackId }: { trackId: string }) {
  if (!trackPattern.test(trackId)) return null;
  return (
    <div className="mt-3 max-w-md">
      <a href={spotifyTrackUrl(trackId)} target="_blank" rel="noopener noreferrer"
        className="mb-1.5 inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-foreground focus-visible:underline">
        <Music2 aria-hidden="true" className="size-3.5" />
        Abrir no Spotify
        <ArrowUpRight aria-hidden="true" className="size-3.5" />
      </a>
      <iframe
        title="Música do perfil no Spotify"
        src={`https://open.spotify.com/embed/track/${trackId}?theme=0`}
        className="block w-full rounded-xl border-0"
        height={80}
        loading="lazy"
        allow="encrypted-media; fullscreen; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}
