import { DarkVideo } from "./video";
import { compactCount } from "./compact-count";
import { videoPath } from "@/lib/darkgram-media";
import Link from "next/link";
import { Copy, Heart, MessageCircle, Pin } from "lucide-react";
import type { DarkgramPost } from "@/lib/darkgram-types";

/** Grade 3 colunas (perfil e Explorar): primeira imagem, contadores no hover. */
export function PostGrid({ posts, showPins = false }: { posts: DarkgramPost[]; showPins?: boolean }) {
  return (
    <ul className="grid grid-cols-3 gap-1 sm:gap-2">
      {posts.map((post) => (
        <li key={post.id}>
          <Link
            href={`/app/darkgram/p/${post.id}`}
            className="group relative block aspect-square overflow-hidden rounded-[2px] bg-surface-wine"
            aria-label={`${showPins && post.isPinned ? "Post fixado" : "Post"} de @${post.author.handle}${post.caption ? `: ${post.caption.slice(0, 80)}` : ""}`}
          >
            {videoPath(post.media[0]?.url) ? (
              <DarkVideo preview src={post.media[0].url} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- URL autenticada ou local, sem cache do otimizador
              <img
                src={post.media[0]?.url}
                alt=""
                loading="lazy"
                className="size-full object-cover transition-transform duration-500 [transition-timing-function:var(--ease-out)] "
              />
            )}
            {showPins && post.isPinned ? (
              <Pin className="absolute top-2 left-2 size-6 rotate-45 rounded-sm bg-background/85 p-1 text-foreground" aria-hidden />
            ) : null}
            {post.media.length > 1 ? (
              <Copy
                className="absolute top-2 right-2 size-4 text-ink-ivory drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]"
                aria-hidden="true"
              />
            ) : null}
            <span className="absolute inset-0 flex items-center justify-center gap-5 bg-background/55 text-sm font-medium text-foreground opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
              <span className="flex items-center gap-1.5 tabular">
                <Heart className="size-4 fill-current" aria-hidden="true" /> {compactCount(post.likeCount)}
              </span>
              <span className="flex items-center gap-1.5 tabular">
                <MessageCircle className="size-4 fill-current" aria-hidden="true" /> {post.commentCount}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
