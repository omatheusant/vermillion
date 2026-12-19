"use client";

import { ArrowRight, Maximize, Minimize, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import "./premiere.css";

function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

type PremiereProps = { src: string; playbackKey?: string } & (
  | { account: string; seconds: number; onPreviewEnd?: never }
  | { account?: never; seconds?: never; onPreviewEnd: () => void }
);

export function Premiere({ src, account, playbackKey, seconds = 0, onPreviewEnd }: PremiereProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const lastSave = useRef(seconds);
  const ending = useRef(false);
  const timer = useRef<number>(0);
  const [phase, setPhase] = useState<"watch" | "fade" | "done">("watch");
  const [playing, setPlaying] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [failed, setFailed] = useState(false);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(seconds);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [full, setFull] = useState<boolean | null>(null);
  const reduced = useReducedMotion();
  const router = useRouter();
  const path = usePathname();
  const done = phase === "done";

  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    el.showModal();
    window.dispatchEvent(new Event("vermillion:cinema"));
    return () => {
      el.close();
      queueMicrotask(() => window.dispatchEvent(new Event("vermillion:cinema")));
    };
  }, [done]);

  useEffect(() => {
    if (done) return;
    if (account && path !== "/app") router.replace("/app");
  }, [account, done, path, router]);

  useEffect(() => {
    if (done || !src) return;
    const el = video.current!;
    function fullscreen() {
      setFull(document.fullscreenEnabled ? !!document.fullscreenElement : null);
    }
    fullscreen();
    document.addEventListener("fullscreenchange", fullscreen);
    const remember = () => {
      if (account && !ending.current && el.currentTime > 0) {
        try { sessionStorage.setItem("intro:" + playbackKey, String(el.currentTime)); } catch {}
      }
    };
    window.addEventListener("pagehide", remember);
    if (el.getAttribute("src") !== src) {
      el.src = src;
      void el.play().catch(() => setPlaying(false));
    }
    return () => {
      window.clearTimeout(timer.current);
      document.removeEventListener("fullscreenchange", fullscreen);
      window.removeEventListener("pagehide", remember);
    };
  }, [done, src, account, playbackKey]);

  useEffect(() => {
    if (phase !== "fade") return;
    const delay = window.setTimeout(() => {
      setPhase("done");
      onPreviewEnd?.();
    }, reduced ? 150 : 2500);
    return () => window.clearTimeout(delay);
  }, [phase, reduced, onPreviewEnd]);

  function wake() {
    setHidden(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (video.current && !video.current.paused) setHidden(true);
    }, 3000);
  }

  function toggle() {
    const el = video.current;
    if (!el) return;
    if (el.paused) void el.play().catch(() => setPlaying(false));
    else el.pause();
  }

  function checkpoint() {
    const position = Math.floor(video.current?.currentTime ?? 0);
    if (!account || ending.current || position === lastSave.current) return;
    lastSave.current = position;
    void createClient().rpc("vm_intro", { op: "progress", p: { account, seconds: position } }).then(() => {});
  }

  function finish() {
    if (ending.current) return;
    ending.current = true;
    video.current?.pause();
    setPhase("fade");
    if (document.fullscreenElement && dialog.current?.contains(document.fullscreenElement)) {
      void document.exitFullscreen().catch(() => {});
    }
    if (!account) return;
    try { sessionStorage.removeItem("intro:" + playbackKey); } catch {}
    // Idempotent. A slow or unavailable database must never block the dashboard.
    const save = () => createClient().rpc("vm_intro", { op: "finish", p: { account } })
      .abortSignal(AbortSignal.timeout(5000));
    void save().then(async ({ error }) => {
      if (error) await save();
    });
  }

  if (done) return null;
  return (
    <dialog
      ref={dialog}
      data-cinema={phase}
      aria-label="Introdução da Vermillion"
      onCancel={(e) => { e.preventDefault(); finish(); }}
      onPointerMove={wake}
      onPointerDown={wake}
      onFocus={wake}
      onKeyDown={(e) => {
        wake();
        if (e.key === " " && e.target === dialog.current) {
          e.preventDefault();
          toggle();
        }
      }}
    >
      <div className="cinema-stage" inert={phase !== "watch"}>
        <div className="cinema-screen" data-idle={playing && hidden}>
          {src && <video
            ref={video}
            preload="metadata"
            playsInline
            onLoadedMetadata={({ currentTarget: el }) => {
              if (Number.isFinite(el.duration)) {
                setDuration(el.duration);
                let resume = seconds;
                try {
                  resume = Number(sessionStorage.getItem("intro:" + playbackKey) ?? seconds);
                  sessionStorage.removeItem("intro:" + playbackKey);
                } catch {}
                if (resume > 0 && resume < el.duration) el.currentTime = resume;
              }
            }}
            onTimeUpdate={({ currentTarget: el }) => {
              setTime(el.currentTime);
              if (Math.abs(el.currentTime - lastSave.current) >= 15) checkpoint();
            }}
            onPlaying={() => { setPlaying(true); wake(); }}
            onPause={(e) => {
              if (!ending.current && !e.currentTarget.ended) {
                setPlaying(false);
                checkpoint();
              }
            }}
            onEnded={finish}
            onError={() => setFailed(true)}
            onVolumeChange={({ currentTarget: el }) => { setVolume(el.volume); setMuted(el.muted); }}
          />}
          {!src ? null : failed ? <p role="status">Não foi possível carregar o trailer.</p> : (
            <>
              {!playing && phase === "watch" && <button className="cinema-play" aria-label="Reproduzir trailer" onClick={toggle}>
                <Play fill="currentColor" />
              </button>}
              <div className="cinema-controls">
                <button aria-label={playing ? "Pausar" : "Reproduzir"} onClick={toggle}>
                  {playing ? <Pause /> : <Play fill="currentColor" />}
                </button>
                <span>{clock(time)} / {clock(duration)}</span>
                <input type="range" aria-label="Progresso" min={0} max={duration} step={0.1}
                  value={Math.min(time, duration)} disabled={!duration}
                  aria-valuetext={clock(time)} onChange={(e) => { video.current!.currentTime = e.target.valueAsNumber; }} />
                <button aria-label={muted || !volume ? "Ativar áudio" : "Silenciar"} onClick={() => {
                  const el = video.current!;
                  el.muted = !el.muted && el.volume > 0;
                  if (!el.volume) el.volume = 1;
                }}>{muted || !volume ? <VolumeX /> : <Volume2 />}</button>
                <input aria-label="Volume" type="range" min={0} max={1} step={0.01} value={muted ? 0 : volume}
                  onChange={(e) => {
                    video.current!.volume = e.target.valueAsNumber;
                    video.current!.muted = false;
                  }} />
                {full !== null && <button aria-label={full ? "Sair da tela cheia" : "Tela cheia"} onClick={() => {
                  const task = full ? document.exitFullscreen() : dialog.current!.querySelector(".cinema-stage")!.requestFullscreen();
                  void task.catch(() => setFull(null));
                }}>{full ? <Minimize /> : <Maximize />}</button>}
              </div>
            </>
          )}
        </div>
        <button className="cinema-skip" onClick={finish}>Pular introdução <ArrowRight /></button>
      </div>
      <div className="cinema-crest" aria-hidden />
    </dialog>
  );
}
