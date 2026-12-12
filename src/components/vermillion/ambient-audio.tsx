"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Volume1, Volume2, VolumeX } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

/** Arquivo em `public/audio/ambiente.mp3`. */
const SRC = "/audio/ambiente.mp3";
/** Clique de interface, recortado do arquivo enviado (0,34 s, mono). */
const CLICK_SRC = "/audio/clique.wav";
/** O que soa ao ser pressionado: links, botões, abas, opções, caixas. */
const CLICKABLE =
  'a[href], button, [role="button"], [role="tab"], [role="menuitem"], [role="option"], [role="checkbox"], [role="radio"], [role="switch"], summary, select, input[type="checkbox"], input[type="radio"]';
const STORAGE_KEY = "vermillion:ambient";
const DEFAULT_VOLUME = 0.35;
const FADE_IN_S = 2.5;
const FADE_OUT_S = 0.6;

interface Prefs {
  volume: number;
  muted: boolean;
}

function readPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Prefs>;
      return {
        volume: typeof p.volume === "number" ? Math.min(1, Math.max(0, p.volume)) : DEFAULT_VOLUME,
        muted: Boolean(p.muted),
      };
    }
  } catch {
    // Armazenamento indisponível (aba anônima, bloqueio): usa o padrão.
  }
  return { volume: DEFAULT_VOLUME, muted: false };
}

function writePrefs(prefs: Prefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Sem armazenamento: a preferência vale só nesta visita.
  }
}

const subscribeNoop = () => () => {};

/** Curva perceptual: o ouvido percebe volume de forma logarítmica. */
const toGain = (v: number) => v * v;
/** O clique acompanha o volume, mas nunca some enquanto não estiver mudo. */
const clickGain = (v: number) => 0.2 + 0.6 * v;

/**
 * Música ambiente do site inteiro, montada uma vez no layout raiz — segue
 * tocando ao navegar entre páginas.
 *
 * - Navegadores bloqueiam áudio com som antes de uma interação; por isso a
 *   música começa (com fade-in) no primeiro clique, toque ou tecla em
 *   qualquer lugar da página. Quem mutou antes não é surpreendido: a
 *   preferência fica salva neste navegador.
 * - Volume via Web Audio (GainNode): funciona também no iPhone, onde
 *   `audio.volume` é somente leitura.
 * - Pausa com fade quando a aba fica oculta e retoma ao voltar.
 * - Se o arquivo não existir ou falhar, o controle simplesmente não
 *   aparece.
 * - Clique de interface em links, botões e abas, no mesmo contexto de
 *   áudio. O botão de mudo silencia música e cliques juntos.
 */
export function AmbientAudio() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const sourceConnectedRef = useRef(false);
  const clickBufferRef = useRef<AudioBuffer | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // No servidor (e na hidratação) o controle não renderiza; preferências
  // salvas só são lidas no cliente.
  const hydrated = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const [initial] = useState<Prefs>(() =>
    typeof window === "undefined" ? { volume: DEFAULT_VOLUME, muted: false } : readPrefs()
  );
  const prefsRef = useRef<Prefs>(initial);

  const [available, setAvailable] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(initial.volume);
  const [muted, setMuted] = useState(initial.muted);
  const [open, setOpen] = useState(false);

  const rampTo = useCallback((target: number, seconds: number) => {
    const ctx = ctxRef.current;
    const gain = gainRef.current;
    if (!ctx || !gain) return;
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(target, now + seconds);
  }, []);

  /** Contexto de áudio, criado só dentro de um gesto (exigência dos navegadores). */
  const getContext = useCallback(() => {
    if (!ctxRef.current) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctxRef.current = new Ctx();
    }
    return ctxRef.current;
  }, []);

  /** Liga o elemento da música ao contexto (uma única vez). */
  const ensureGraph = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return null;
    const ctx = getContext();
    if (!sourceConnectedRef.current) {
      const source = ctx.createMediaElementSource(audio);
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(gain).connect(ctx.destination);
      gainRef.current = gain;
      sourceConnectedRef.current = true;
    }
    return ctx;
  }, [getContext]);

  const start = useCallback(async () => {
    const audio = audioRef.current;
    const ctx = ensureGraph();
    if (!audio || !ctx) return;
    try {
      if (ctx.state === "suspended") await ctx.resume();
      await audio.play();
      setPlaying(true);
      const { volume: v, muted: m } = prefsRef.current;
      rampTo(m ? 0 : toGain(v), FADE_IN_S);
    } catch {
      // Ainda bloqueado: tenta de novo no próximo gesto.
    }
  }, [ensureGraph, rampTo]);

  // Elemento de áudio (só no cliente).
  useEffect(() => {
    // preload "none": ninguém baixa o arquivo inteiro antes de a música de
    // fato começar. Um HEAD leve confirma que ele existe.
    const audio = new Audio();
    audio.src = SRC;
    audio.loop = true;
    audio.preload = "none";
    const onError = () => setAvailable(false);
    audio.addEventListener("error", onError);
    audioRef.current = audio;
    fetch(SRC, { method: "HEAD" })
      .then((res) => {
        if (!res.ok) setAvailable(false);
      })
      .catch(() => setAvailable(false));

    return () => {
      audio.removeEventListener("error", onError);
      audio.pause();
      audio.src = "";
      void ctxRef.current?.close();
      ctxRef.current = null;
      gainRef.current = null;
      sourceConnectedRef.current = false;
      clickBufferRef.current = null;
    };
  }, []);

  // Primeiro gesto em qualquer lugar inicia a música — exceto se for no
  // próprio controle (lá, o clique decide por si) ou se o visitante mutou.
  useEffect(() => {
    if (!hydrated || !available || playing) return;
    function onGesture(event: Event) {
      if (rootRef.current?.contains(event.target as Node)) return;
      if (prefsRef.current.muted) return;
      void start();
    }
    const events = ["pointerdown", "keydown", "touchend"] as const;
    events.forEach((e) => window.addEventListener(e, onGesture, { passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, onGesture));
  }, [hydrated, available, playing, start]);

  // Clique de interface: toca ao pressionar (não ao soltar), para soar
  // junto com o gesto. O arquivo (30 KB) é baixado logo de início; o
  // primeiro toque só decodifica e já toca.
  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    let pending: Promise<AudioBuffer | null> | null = null;
    const raw = fetch(CLICK_SRC)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .catch(() => null);

    function decode(ctx: AudioContext) {
      pending ??= raw.then((data) => (data ? ctx.decodeAudioData(data) : null)).catch(() => null);
      return pending;
    }

    function play(ctx: AudioContext, buffer: AudioBuffer) {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = clickGain(prefsRef.current.volume);
      source.buffer = buffer;
      source.connect(gain).connect(ctx.destination);
      source.start();
    }

    function onPress(event: PointerEvent) {
      if (event.button !== 0 || prefsRef.current.muted) return;
      const target = (event.target as Element | null)?.closest?.(CLICKABLE);
      if (!target || target.matches(":disabled, [aria-disabled='true']")) return;

      const ctx = getContext();
      if (ctx.state === "suspended") void ctx.resume();
      const buffer = clickBufferRef.current;
      if (buffer) {
        play(ctx, buffer);
        return;
      }
      void decode(ctx).then((decoded) => {
        if (cancelled || !decoded) return;
        clickBufferRef.current = decoded;
        play(ctx, decoded);
      });
    }

    window.addEventListener("pointerdown", onPress, { capture: true, passive: true });
    return () => {
      cancelled = true;
      window.removeEventListener("pointerdown", onPress, { capture: true });
    };
  }, [hydrated, getContext]);

  // Aba oculta: fade-out e pausa; ao voltar, retoma.
  useEffect(() => {
    if (!playing) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function onVisibility() {
      const audio = audioRef.current;
      if (!audio) return;
      if (document.visibilityState === "hidden") {
        rampTo(0, FADE_OUT_S);
        timer = setTimeout(() => audio.pause(), FADE_OUT_S * 1000);
      } else {
        clearTimeout(timer);
        void audio.play().then(() => {
          const { volume: v, muted: m } = prefsRef.current;
          rampTo(m ? 0 : toGain(v), 1.2);
        });
      }
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [playing, rampTo]);

  // Fecha o painel ao clicar fora ou com Esc.
  useEffect(() => {
    if (!open) return;
    function onDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function commit(next: Prefs) {
    prefsRef.current = next;
    setVolume(next.volume);
    setMuted(next.muted);
    writePrefs(next);
  }

  function toggleMute() {
    const nextMuted = !muted;
    commit({ volume, muted: nextMuted });
    if (!playing) {
      if (!nextMuted) void start();
      return;
    }
    rampTo(nextMuted ? 0 : toGain(volume), nextMuted ? 0.25 : 0.6);
  }

  function changeVolume(value: number) {
    const nextMuted = value === 0;
    commit({ volume: value, muted: nextMuted });
    if (!playing && !nextMuted) {
      void start();
      return;
    }
    rampTo(nextMuted ? 0 : toGain(value), 0.08);
  }

  if (!hydrated || !available) return null;

  const audible = playing && !muted;
  const Icon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  const percent = Math.round(volume * 100);

  return (
    <div ref={rootRef} className="fixed right-4 bottom-4 z-40 flex items-center gap-2 sm:right-6 sm:bottom-6">
      <div
        id="ambient-volume-panel"
        inert={!open}
        className={cn(
          "flex h-11 items-center gap-3 overflow-hidden rounded-sm border border-border bg-surface-ebony/90 backdrop-blur-md transition-[width,opacity,padding] duration-300 [transition-timing-function:var(--ease-out)]",
          open ? "w-48 px-4 opacity-100" : "pointer-events-none w-0 border-transparent px-0 opacity-0"
        )}
      >
        <Slider
          value={[muted ? 0 : percent]}
          min={0}
          max={100}
          step={1}
          onValueChange={([v]) => changeVolume(v / 100)}
          aria-label="Volume da música ambiente"
        />
        <span className="w-8 text-right text-xs text-ink-muted tabular">{muted ? 0 : percent}</span>
      </div>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="ambient-volume-panel"
        aria-label={open ? "Fechar controle de som" : "Abrir controle de som"}
        className="group relative inline-flex h-11 items-center gap-2.5 rounded-sm border border-border bg-surface-ebony/90 px-3 text-ink-muted shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] backdrop-blur-md transition-colors hover:border-ornament-gold/60 hover:text-foreground"
      >
        <span aria-hidden="true" className="flex h-4 items-end gap-[3px]">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={cn(
                "w-[3px] origin-bottom rounded-full bg-accent-crimson-bright",
                audible ? "animate-eq" : "scale-y-[0.25] opacity-50"
              )}
              style={{ height: "100%", animationDelay: `${[0, 260, 120, 380][i]}ms` }}
            />
          ))}
        </span>
        <span className="sr-only">{audible ? "Música tocando" : "Música pausada"}</span>
      </button>

      <button
        type="button"
        onClick={toggleMute}
        aria-pressed={muted}
        aria-label={muted ? "Ativar som" : "Silenciar"}
        className="inline-flex size-11 items-center justify-center rounded-sm border border-border bg-surface-ebony/90 text-ink-muted shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] backdrop-blur-md transition-colors hover:border-ornament-gold/60 hover:text-foreground"
      >
        <Icon className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
