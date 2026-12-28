"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, LoaderCircle, Pause, Play } from "lucide-react";
import { spotifyTrackUrl, trackPattern } from "@/lib/darkgram-spotify";

type Controller = {
  addListener(event: "ready", callback: () => void): void;
  addListener(event: "playback_update", callback: (event: {
    data: { isPaused: boolean; position: number; duration: number };
  }) => void): void;
  togglePlay(): void;
  destroy(): void;
};

type SpotifyAPI = {
  createController(node: HTMLElement, options: { uri: string; width: string; height: number; theme: string },
    callback: (controller: Controller) => void): void;
};

let api: Promise<SpotifyAPI> | undefined;
function loadSpotify() {
  if (!api) {
    api = new Promise<SpotifyAPI>((resolve, reject) => {
      const host = window as Window & { onSpotifyIframeApiReady?: (value: SpotifyAPI) => void };
      host.onSpotifyIframeApiReady = resolve;
      const script = document.createElement("script");
      script.src = "https://open.spotify.com/embed/iframe-api/v1";
      script.onerror = () => {
        api = undefined;
        script.remove();
        reject(new Error("Spotify indisponível"));
      };
      document.head.append(script);
    });
  }
  return api;
}

export function ProfileMusic({ trackId, title, preview = false }: { trackId: string; title?: string; preview?: boolean }) {
  const [status, setStatus] = useState<"loading" | "playing" | "paused" | "failed">("loading");
  const [progress, setProgress] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const mount = useRef<HTMLDivElement>(null);
  const player = useRef<Controller | null>(null);

  const playing = status === "playing";
  const label = title || (preview ? "Prévia da música" : "Música do perfil");

  useEffect(() => {
    const container = mount.current;
    if (!container || !trackPattern.test(trackId)) return;
    let disposed = false;
    const fail = () => {
      if (disposed) return;
      // O carregador pode iniciar sem concluir o download do SDK.
      if (!player.current) api = undefined;
      setStatus("failed");
    };
    const timeout = window.setTimeout(fail, 12000);
    loadSpotify().then((spotify) => {
      if (disposed) return;
      // A API substitui o elemento recebido. O contêiner externo pertence ao React.
      const target = document.createElement("div");
      container.append(target);
      spotify.createController(target, { uri: "spotify:track:" + trackId, width: "100%", height: 80, theme: "dark" }, (controller) => {
        if (disposed) return controller.destroy();
        // O SDK usa loading="lazy". Sem área visível o navegador adia a
        // navegação para sempre e o controlador nunca emite "ready".
        const frame = container.querySelector("iframe");
        if (frame) frame.loading = "eager";
        player.current = controller;
        controller.addListener("ready", () => {
          if (disposed) return;
          window.clearTimeout(timeout);
          setStatus("paused");
        });
        controller.addListener("playback_update", ({ data }) => {
          if (disposed) return;
          window.clearTimeout(timeout);
          setStatus(data.isPaused ? "paused" : "playing");
          setProgress(data.duration > 0 ? Math.min(1, data.position / data.duration) : 0);
        });
      });
    }).catch(fail);
    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      player.current?.destroy();
      player.current = null;
      container.replaceChildren();
    };
  }, [trackId, attempt]);

  if (!trackPattern.test(trackId)) return null;
  return (
    <div className="mt-2 max-w-[17rem] text-xs text-ink-muted">
      <div className="flex items-center gap-2">
        <button type="button" disabled={status === "loading"}
          aria-label={`${status === "failed" ? "Tentar novamente" : playing ? "Pausar" : "Tocar"} · ${label}`}
          onClick={() => {
            if (status === "failed") {
              setStatus("loading");
              setAttempt(value => value + 1);
            } else {
              player.current?.togglePlay();
            }
          }}
          className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-background/30 text-foreground hover:bg-surface-wine">
          {status === "loading" ? <LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />
            : playing ? <Pause aria-hidden className="size-3.5 fill-current" /> : <Play aria-hidden className="ml-0.5 size-3.5 fill-current" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-foreground" title={label}>{label}</p>
          <div aria-hidden className="mt-1.5 h-0.5 overflow-hidden rounded-full bg-foreground/20">
            <div className="h-full bg-foreground/80" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
        <a href={spotifyTrackUrl(trackId)} target="_blank" rel="noopener noreferrer"
          aria-label="Abrir no Spotify em nova aba" className="flex min-h-9 items-center gap-0.5 text-[11px] hover:text-foreground">
          Spotify <ArrowUpRight aria-hidden className="size-3" />
        </a>
      </div>
      {status === "failed" && <p role="status">Não foi possível carregar a faixa. Toque para tentar novamente ou abra no Spotify.</p>}
      <div ref={mount} hidden inert aria-hidden="true" />
    </div>
  );
}
