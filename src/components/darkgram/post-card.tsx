"use client";

import { DarkVideo } from "./video";
import { compactCount } from "./compact-count";
import { videoPath } from "@/lib/darkgram-media";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useState, useTransition } from "react";
import {
  ChevronLeft,
  CalendarClock,
  ChevronRight,
  Flag,
  Heart,
  Link2,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pin,
  PinOff,
  Trash2,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DarkgramAvatar } from "@/components/darkgram/darkgram-avatar";
import { ReportDialog } from "@/components/darkgram/report-dialog";
import { RichCaption } from "@/components/darkgram/rich-caption";
import { deletePostAction, setPostDateAction, setPostPinnedAction, toggleLikeAction } from "@/lib/darkgram-actions";
import type { DarkgramPost } from "@/lib/darkgram-types";
import { localMinute, postInstant, PostDateField } from "./post-date";
import { cn } from "@/lib/utils";

export function PostCard({
  post,
  canInteract,
  showAllComments = false,
  priority = false,
}: {
  post: DarkgramPost;
  /** Há um perfil ativo (não memorial) para curtir/comentar. */
  canInteract: boolean;
  showAllComments?: boolean;
  priority?: boolean;
}) {
  const router = useRouter();
  const [like, setLike] = useOptimistic(
    { liked: post.likedByActive, count: post.likeCount },
    (_state, next: { liked: boolean; count: number }) => next,
  );
  const [, startTransition] = useTransition();
  const [burst, setBurst] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [date, setDate] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string>();
  const [savingDate, startDate] = useTransition();
  const [copied, setCopied] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pinning, startPin] = useTransition();
  const [deleting, startDelete] = useTransition();

  function toggleLike(force?: boolean) {
    if (!canInteract) return;
    const liked = force ?? !like.liked;
    if (liked === like.liked) return;
    startTransition(async () => {
      setLike({ liked, count: like.count + (liked ? 1 : -1) });
      const result = await toggleLikeAction(post.id, liked);
      if (result.error) setError(result.error);
      router.refresh();
    });
  }

  function onDoubleTap() {
    if (!canInteract) return;
    setBurst(true);
    window.setTimeout(() => setBurst(false), 700);
    toggleLike(true);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/app/darkgram/p/${post.id}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Não foi possível copiar o link.");
    }
    setMenuOpen(false);
  }

  const caption = post.caption ?? "";
  const longCaption = caption.length > 140 && !showAllComments;
  const ratio = post.media[0]?.width && post.media[0]?.height ? `${post.media[0].width} / ${post.media[0].height}` : "4 / 5";

  return (
    <article className="overflow-hidden rounded-sm border border-border/70 bg-background/75 backdrop-blur-md">
      <header className="flex items-center gap-3 px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Link href={`/app/darkgram/u/${post.author.handle}`} className="shrink-0">
            <DarkgramAvatar profile={post.author} size="sm" />
          </Link>
          <span className="min-w-0">
            <Link href={`/app/darkgram/u/${post.author.handle}`} className="block truncate text-sm font-medium text-foreground">
              {post.author.displayName}
            </Link>
            <Link href={`/app/darkgram/u/${post.author.handle}`} className="block truncate text-xs text-ink-muted">
              @{post.author.handle}
              {post.author.memorial ? " · em memória" : ""}
            </Link>
            {post.location ? (
              post.location.href ? (
                <Link
                  href={post.location.href}
                  className="flex items-center gap-1 truncate text-xs text-ink-ivory/80 transition-colors hover:text-ornament-gold"
                >
                  <MapPin className="size-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{post.location.name}</span>
                </Link>
              ) : (
                <span className="flex items-center gap-1 truncate text-xs text-ink-ivory/80">
                  <MapPin className="size-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{post.location.name}</span>
                </span>
              )
            ) : null}
          </span>
        </div>
        <time suppressHydrationWarning dateTime={post.publishedAt} className="shrink-0 text-xs text-ink-muted">
          {new Date(post.publishedAt).toLocaleString("pt-BR", {dateStyle:"short", timeStyle:"short"})}
        </time>
        <div className="relative">
          <button
            type="button"
            aria-label="Mais opções"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className="inline-flex size-8 items-center justify-center rounded-sm text-ink-muted transition-colors hover:bg-surface-wine hover:text-foreground"
          >
            <MoreHorizontal className="size-4" />
          </button>
          {menuOpen ? (
            <>
              <button
                type="button"
                aria-label="Fechar"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 z-50 mt-1 w-48 rounded-sm border border-border bg-surface-ebony/95 p-1 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.9)] backdrop-blur-md">
                <button
                  type="button"
                  onClick={copyLink}
                  className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm text-foreground hover:bg-surface-wine"
                >
                  <Link2 className="size-4" /> Copiar link
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setReportOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm text-foreground hover:bg-surface-wine"
                >
                  <Flag className="size-4" /> Denunciar
                </button>
                {post.canEdit && (
                  <button type="button" className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm text-foreground hover:bg-surface-wine"
                    onClick={() => {
                      setMenuOpen(false);
                      setDateError(undefined);
                      setDate(localMinute(new Date(post.publishedAt)));
                    }}>
                    <CalendarClock className="size-4" aria-hidden /> Alterar data e hora
                  </button>
                )}
                {post.canEdit ? (
                  <button
                    type="button"
                    disabled={pinning}
                    onClick={() => {
                      setMenuOpen(false);
                      setError(undefined);
                      startPin(async () => {
                        const result = await setPostPinnedAction(post.id, !post.isPinned);
                        if (result.error) setError(result.error);
                      });
                    }}
                    className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm text-foreground hover:bg-surface-wine"
                  >
                    {post.isPinned ? <PinOff className="size-4" aria-hidden /> : <Pin className="size-4" aria-hidden />}
                    {post.isPinned ? "Desafixar do perfil" : "Fixar no perfil"}
                  </button>
                ) : null}
                {post.canDelete ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setConfirmOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm text-accent-crimson-bright hover:bg-surface-wine"
                  >
                    <Trash2 className="size-4" /> Apagar post
                  </button>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      </header>

      <div className="relative">
        <Carousel media={post.media} ratio={ratio} onDoubleTap={onDoubleTap} burst={burst} priority={priority} />
        {post.tagged.length > 0 ? (
          <>
            <button
              type="button"
              aria-label={
                tagsOpen
                  ? "Esconder pessoas marcadas"
                  : `Ver ${post.tagged.length === 1 ? "a pessoa marcada" : `as ${post.tagged.length} pessoas marcadas`}`
              }
              aria-expanded={tagsOpen}
              onClick={() => setTagsOpen((o) => !o)}
              className="absolute bottom-3 left-3 z-20 inline-flex size-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/80"
            >
              <UserRound className="size-4" aria-hidden="true" />
            </button>
            {tagsOpen ? (
              <ul
                aria-label="Pessoas marcadas"
                className="absolute inset-x-3 bottom-14 z-20 flex flex-wrap justify-center gap-1.5"
              >
                {post.tagged.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/app/darkgram/u/${p.handle}`}
                      className="inline-flex items-center rounded-sm bg-black/75 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm hover:bg-black/90"
                    >
                      {p.handle}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : null}
      </div>

      <div className="px-4 pt-3 pb-4">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={like.liked ? "Descurtir" : "Curtir"}
            aria-pressed={like.liked}
            disabled={!canInteract}
            onClick={() => toggleLike()}
            className="-ml-2 inline-flex size-10 items-center justify-center rounded-sm transition-transform active:scale-90 disabled:opacity-40"
          >
            <Heart
              className={cn(
                "size-6 transition-colors",
                like.liked ? "fill-accent-crimson-bright text-accent-crimson-bright" : "text-foreground",
              )}
            />
          </button>
          <Link
            href={`/app/darkgram/p/${post.id}#comentar`}
            aria-label="Comentar"
            className="inline-flex size-10 items-center justify-center rounded-sm text-foreground transition-transform active:scale-90"
          >
            <MessageCircle className="size-6" />
          </Link>
          {copied ? <span className="ml-auto text-xs text-ornament-gold">Link copiado</span> : null}
        </div>

        <p className="mt-1 text-sm font-medium text-foreground tabular">
          {compactCount(like.count)} {like.count === 1 ? "curtida" : "curtidas"}
        </p>

        {caption ? (
          <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-ink-ivory/85">
            <Link href={`/app/darkgram/u/${post.author.handle}`} className="mr-1.5 font-medium text-foreground">
              {post.author.handle}
            </Link>
            <RichCaption text={longCaption && !expanded ? `${caption.slice(0, 140).trimEnd()}… ` : caption} />
            {longCaption && !expanded ? (
              <button type="button" onClick={() => setExpanded(true)} className="text-ink-muted hover:text-foreground">
                mais
              </button>
            ) : null}
          </p>
        ) : null}

        {!showAllComments && post.commentCount > 0 ? (
          <Link href={`/app/darkgram/p/${post.id}`} className="mt-1.5 block text-sm text-ink-muted hover:text-foreground">
            {post.commentCount === 1 ? "Ver o comentário" : `Ver os ${post.commentCount} comentários`}
          </Link>
        ) : null}

        {error ? (
          <p role="alert" className="mt-2 text-xs text-accent-crimson-bright">
            {error}
          </p>
        ) : null}
      </div>

      <ReportDialog open={reportOpen} onOpenChange={setReportOpen} targetKind="post" targetId={post.id} />
      <Dialog open={date !== null} onOpenChange={open => { if (!open) setDate(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Alterar data e hora</DialogTitle>
            <DialogDescription>A alteração vale para esta publicação no Darkgram.</DialogDescription>
          </DialogHeader>
          <PostDateField value={date ?? ""} onChange={setDate} />
          {dateError && <p role="alert" className="text-sm text-accent-crimson-bright">{dateError}</p>}
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="ghost">Cancelar</Button></DialogClose>
            <Button type="button" disabled={savingDate || !date} onClick={() => {
              const instant = postInstant(date ?? "");
              if (!instant) return setDateError("Confira a data e a hora.");
              startDate(async () => {
                const result = await setPostDateAction(post.id, post.publishedAt, instant);
                if (result.error) return setDateError(result.error);
                setDate(null);
              });
            }}>{savingDate ? "Salvando…" : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apagar este post?</DialogTitle>
            <DialogDescription>
              Some do feed, leva junto curtidas e comentários e é removido do Discord. Não dá para desfazer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost" size="sm">
                Manter
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={deleting}
              onClick={() =>
                startDelete(async () => {
                  const result = await deletePostAction(post.id);
                  if (result.error) {
                    setError(result.error);
                    setConfirmOpen(false);
                    return;
                  }
                  setConfirmOpen(false);
                  if (showAllComments) router.push("/app/darkgram");
                  router.refresh();
                })
              }
            >
              {deleting ? "Apagando…" : "Apagar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  );
}

function Carousel({
  media,
  ratio,
  onDoubleTap,
  burst,
  priority,
}: {
  media: DarkgramPost["media"];
  ratio: string;
  onDoubleTap: () => void;
  burst: boolean;
  priority: boolean;
}) {
  const [index, setIndex] = useState(0);
  const touch = useRef<number | null>(null);
  const lastTap = useRef(0);
  const count = media.length;
  const go = (next: number) => setIndex(Math.max(0, Math.min(count - 1, next)));

  return (
    <div
      className="relative select-none overflow-hidden bg-surface-wine"
      style={{ aspectRatio: ratio }}
      onDoubleClick={onDoubleTap}
      onTouchStart={(e) => {
        touch.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const start = touch.current;
        touch.current = null;
        if (start === null) return;
        const dx = e.changedTouches[0].clientX - start;
        if (Math.abs(dx) > 40) {
          go(index + (dx < 0 ? 1 : -1));
          return;
        }
        const now = Date.now();
        if (now - lastTap.current < 300) onDoubleTap();
        lastTap.current = now;
      }}
    >
      <div
        className="flex h-full transition-transform duration-300 [transition-timing-function:var(--ease-out)]"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {media.map((m, i) =>
          videoPath(m.url) ? (
            <DarkVideo key={m.url} src={m.url} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={i}
              src={m.url}
              alt=""
              draggable={false}
              loading={priority && i === 0 ? "eager" : "lazy"}
              className="h-full w-full shrink-0 object-cover"
            />
          ),
        )}
      </div>

      <Heart
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-1/2 left-1/2 size-24 -translate-x-1/2 -translate-y-1/2 fill-accent-crimson-bright text-accent-crimson-bright drop-shadow-[0_8px_24px_rgba(0,0,0,0.6)] transition-[opacity,transform] duration-300 [transition-timing-function:var(--ease-out)]",
          burst ? "scale-100 opacity-95" : "scale-50 opacity-0",
        )}
      />

      {count > 1 ? (
        <>
          {index > 0 ? (
            <button
              type="button"
              aria-label="Imagem anterior"
              onClick={() => go(index - 1)}
              className="absolute top-1/2 left-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-background/70 text-foreground backdrop-blur-sm transition-opacity hover:bg-background/90"
            >
              <ChevronLeft className="size-4" />
            </button>
          ) : null}
          {index < count - 1 ? (
            <button
              type="button"
              aria-label="Próxima imagem"
              onClick={() => go(index + 1)}
              className="absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-background/70 text-foreground backdrop-blur-sm transition-opacity hover:bg-background/90"
            >
              <ChevronRight className="size-4" />
            </button>
          ) : null}
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden="true">
            {media.map((_, i) => (
              <span
                key={i}
                className={cn("size-1.5 rounded-full transition-colors", i === index ? "bg-ornament-gold" : "bg-ink-ivory/40")}
              />
            ))}
          </div>
          <span className="absolute top-3 right-3 rounded-full bg-background/70 px-2 py-0.5 text-[0.65rem] text-foreground tabular backdrop-blur-sm">
            {index + 1}/{count}
          </span>
        </>
      ) : null}
    </div>
  );
}
