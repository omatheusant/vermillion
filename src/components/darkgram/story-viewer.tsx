"use client";

import { videoPath } from "@/lib/darkgram-media";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Eye, Flag, Pause, Play, Trash2, X } from "lucide-react";
import { DarkgramAvatar } from "@/components/darkgram/darkgram-avatar";
import { ReportDialog } from "@/components/darkgram/report-dialog";
import { deleteStoryAction, getStoryViewersAction, markStorySeenAction } from "@/lib/darkgram-actions";
import { relativeTime, STORY_DURATION_MS, type DarkgramStoryGroup } from "@/lib/darkgram-types";
import { cn } from "@/lib/utils";

type Viewer = Awaited<ReturnType<typeof getStoryViewersAction>>[number];

/**
 * Stories em tela cheia: progresso por story, avanço automático, toque nas
 * laterais para navegar, segurar para pausar, setas/Esc no teclado. Ao
 * terminar um perfil, passa para o próximo da bandeja.
 */
export function StoryViewer({
  groups,
  startGroup,
  canInteract,
  onClose,
}: {
  groups: DarkgramStoryGroup[];
  startGroup: number;
  canInteract: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [groupIndex, setGroupIndex] = useState(startGroup);
  const [storyIndex, setStoryIndex] = useState(() => {
    const first = groups[startGroup]?.stories.findIndex((s) => !s.seen) ?? 0;
    return first < 0 ? 0 : first;
  });
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [viewers, setViewers] = useState<Viewer[] | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [deleting, startDelete] = useTransition();
  const [loaded, setLoaded] = useState(false);
  const holdTimer = useRef<number | null>(null);
  const held = useRef(false);
  const seenSent = useRef(new Set<string>());
  const progressRef = useRef(0);

  const video = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const group = groups[groupIndex];
  const story = group?.stories[storyIndex];
  const overlayOpen = viewers !== null || reportOpen;
  const isPaused = paused || overlayOpen || !loaded;

  const close = useCallback(() => {
    onClose();
    router.refresh(); // anéis "visto" atualizados
  }, [onClose, router]);

  const next = useCallback(() => {
    if (!group) return;
    setLoaded(false);
    progressRef.current = 0;
    setProgress(0);
    if (storyIndex < group.stories.length - 1) setStoryIndex(storyIndex + 1);
    else if (groupIndex < groups.length - 1) {
      setGroupIndex(groupIndex + 1);
      setStoryIndex(0);
    } else close();
  }, [group, storyIndex, groupIndex, groups.length, close]);

  const prev = useCallback(() => {
    if (!storyIndex && !groupIndex) {
      if (video.current) video.current.currentTime = 0;
      progressRef.current = 0;
      return;
    }
    setLoaded(false);
    progressRef.current = 0;
    setProgress(0);
    if (storyIndex > 0) setStoryIndex(storyIndex - 1);
    else if (groupIndex > 0) {
      const target = groups[groupIndex - 1];
      setGroupIndex(groupIndex - 1);
      setStoryIndex(target.stories.length - 1);
    }
  }, [storyIndex, groupIndex, groups]);

  // Marca como visto (uma vez por story; o próprio perfil não conta).
  useEffect(() => {
    if (!story || !loaded || group.own || !canInteract || seenSent.current.has(story.id)) return;
    seenSent.current.add(story.id);
    void markStorySeenAction(story.id);
  }, [story, loaded, group, canInteract]);

  // Relógio do progresso: avança sozinho ao completar 5 s.
  const nextRef = useRef(next);
  useEffect(() => {
    nextRef.current = next;
  }, [next]);
  useEffect(() => {
    if (video.current) {
      if (isPaused) video.current.pause();
      else void video.current.play().catch(() => setPaused(true));
      return;
    }
    if (isPaused || !story) return;
    let frame = 0;
    let last = performance.now();
    let value = progressRef.current;
    const tick = (now: number) => {
      value += (now - last) / STORY_DURATION_MS;
      last = now;
      if (value >= 1) {
        nextRef.current();
        return;
      }
      progressRef.current = value;
      setProgress(value);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isPaused, story]);

  // Teclado + trava a rolagem da página.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (overlayOpen) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [close, next, prev, overlayOpen]);

  if (!group || !story) return null;

  function onPointerDown() {
    held.current = false;
    holdTimer.current = window.setTimeout(() => {
      held.current = true;
      setPaused(true);
    }, 220);
  }
  function onPointerUp(side: "left" | "right") {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    if (held.current) {
      setPaused(false);
      held.current = false;
      return;
    }
    if (side === "left") prev();
    else next();
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Stories de @${group.profile.handle}`}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95"
    >
      <button
        type="button"
        aria-label="Fechar stories"
        onClick={close}
        className="absolute inset-0 hidden cursor-default sm:block"
      />

      <div className="relative h-full w-full overflow-hidden bg-surface-ebony sm:h-[min(92vh,860px)] sm:w-auto sm:aspect-[9/16] sm:rounded-sm">
        {videoPath(story.url) ? (
          <video
            key={story.id}
            ref={video}
            muted={muted}
            playsInline
            src={story.url}
            onLoadedData={() => {
              document.querySelectorAll("video").forEach((v) => {
                if (v !== video.current) v.pause();
              });
              setLoaded(true);
            }}
            onError={next}
            onEnded={next}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (v.duration) setProgress(v.currentTime / v.duration);
            }}
            className="absolute inset-0 size-full object-contain"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- URL autenticada ou local, sem cache do otimizador
          <img
            key={story.id}
            src={story.url}
            alt={story.caption ?? `Story de @${group.profile.handle}`}
            onLoad={() => setLoaded(true)}
            onError={next}
            className="absolute inset-0 size-full object-cover"
            draggable={false}
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/70 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/75 to-transparent"
        />

        {/* Progresso */}
        <div className="absolute inset-x-3 top-3 z-10 flex gap-1" aria-hidden="true">
          {group.stories.map((s, i) => (
            <span key={s.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
              <span
                className="block h-full bg-white"
                style={{ width: `${i < storyIndex ? 100 : i === storyIndex ? progress * 100 : 0}%` }}
              />
            </span>
          ))}
        </div>

        {/* Cabeçalho */}
        <div className="absolute inset-x-3 top-6 z-20 flex items-center gap-2.5">
          <DarkgramAvatar profile={group.profile} size="xs" />
          <span className="min-w-0 truncate text-sm font-medium text-white">{group.profile.handle}</span>
          <span className="shrink-0 text-xs text-white/70">{relativeTime(story.createdAt)}</span>
          <span className="ml-auto flex items-center gap-1">
            <button
              type="button"
              aria-label={paused ? "Continuar" : "Pausar"}
              onClick={() => setPaused((p) => !p)}
              className="inline-flex size-8 items-center justify-center rounded-full text-white/90 hover:bg-white/10"
            >
              {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
            </button>
            <button
              type="button"
              aria-label="Fechar stories"
              onClick={close}
              className="inline-flex size-8 items-center justify-center rounded-full text-white/90 hover:bg-white/10"
            >
              <X className="size-5" />
            </button>
          </span>
        </div>

        {/* Zonas de toque */}
        <button
          type="button"
          aria-label="Story anterior"
          className="absolute inset-y-0 left-0 z-10 w-1/3"
          onPointerDown={onPointerDown}
          onPointerUp={() => onPointerUp("left")}
          onPointerLeave={() => holdTimer.current && window.clearTimeout(holdTimer.current)}
        />
        <button
          type="button"
          aria-label="Próximo story"
          className="absolute inset-y-0 right-0 z-10 w-2/3"
          onPointerDown={onPointerDown}
          onPointerUp={() => onPointerUp("right")}
          onPointerLeave={() => holdTimer.current && window.clearTimeout(holdTimer.current)}
        />

        {/* Legenda e ações */}
        <div className="absolute inset-x-4 bottom-4 z-20 space-y-3">
          {story.closeOnly && <span className="rounded-full bg-blue-800 px-3 py-1 text-xs text-white">Close Friends</span>}
          {videoPath(story.url) && (
            <button className="ml-2 rounded bg-black/70 p-2 text-white" onClick={() => setMuted(!muted)}>
              {muted ? "Ativar som" : "Silenciar"}
            </button>
          )}
          {story.caption ? (
            <p className="text-center text-[0.95rem] leading-snug text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
              {story.caption}
            </p>
          ) : null}
          <div className="flex items-center justify-between">
            {group.canManage ? (
              <>
                <button
                  type="button"
                  onClick={async () => setViewers(await getStoryViewersAction(story.id))}
                  className="inline-flex items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 text-sm text-white backdrop-blur-sm hover:bg-black/60"
                >
                  <Eye className="size-4" /> Visto por
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() =>
                    startDelete(async () => {
                      const result = await deleteStoryAction(story.id);
                      if (!result.error) close();
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 text-sm text-white backdrop-blur-sm hover:bg-black/60"
                >
                  <Trash2 className="size-4" /> {deleting ? "Apagando…" : "Apagar"}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="ml-auto inline-flex items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 text-xs text-white/85 backdrop-blur-sm hover:bg-black/60"
              >
                <Flag className="size-3.5" /> Denunciar
              </button>
            )}
          </div>
        </div>

        {/* Quem viu */}
        {viewers !== null ? (
          <div className="absolute inset-x-0 bottom-0 z-30 max-h-[60%] overflow-y-auto rounded-t-md border-t border-border bg-surface-ebony/97 p-4 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <p className="font-display text-lg text-foreground">
                Visto por <span className="text-sm text-ink-muted tabular">{viewers.length}</span>
              </p>
              <button
                type="button"
                aria-label="Fechar lista"
                onClick={() => setViewers(null)}
                className="inline-flex size-8 items-center justify-center rounded-full text-ink-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
            {viewers.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-muted">Ninguém viu ainda.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {viewers.map((v) => (
                  <li key={v.handle} className="flex items-center gap-3">
                    <DarkgramAvatar profile={v} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-foreground">{v.displayName}</span>
                      <span className="block truncate text-xs text-ink-muted">@{v.handle}</span>
                    </span>
                    <span className="text-xs text-ink-muted">{relativeTime(v.viewedAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>

      <ReportDialog open={reportOpen} onOpenChange={setReportOpen} targetKind="story" targetId={story.id} />
      <span className={cn("sr-only")} aria-live="polite">
        Story {storyIndex + 1} de {group.stories.length}
      </span>
    </div>,
    document.body,
  );
}
