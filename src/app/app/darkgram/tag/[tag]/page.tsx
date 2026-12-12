import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PostGrid } from "@/components/darkgram/post-grid";
import { getDarkgramContext, getPostsByTag } from "@/lib/darkgram";

export async function generateMetadata({ params }: { params: Promise<{ tag: string }> }): Promise<Metadata> {
  const { tag } = await params;
  return { title: `#${decodeURIComponent(tag)}` };
}

export default async function TagPage({ params }: { params: Promise<{ tag: string }> }) {
  const { tag: raw } = await params;
  const tag = decodeURIComponent(raw).toLowerCase();
  if (!/^[\p{L}\p{N}_]{1,50}$/u.test(tag)) notFound();
  const ctx = await getDarkgramContext();
  if (!ctx) notFound();
  const posts = await getPostsByTag(ctx, tag);

  return (
    <div className="mx-auto max-w-[935px]">
      <Link href="/app/darkgram/explorar" className="link-gilded text-sm text-ink-muted">
        Voltar ao Explorar
      </Link>
      <header className="mt-6 flex items-end gap-4 border-b border-border/60 pb-6">
        <span aria-hidden="true" className="font-display text-6xl leading-none text-ornament-gold/80">
          #
        </span>
        <div>
          <h1 className="font-display text-4xl text-foreground">{tag}</h1>
          <p className="mt-1 text-sm text-ink-muted tabular">
            {posts.length} {posts.length === 1 ? "post" : "posts"}
          </p>
        </div>
      </header>
      <div className="mt-6">
        {posts.length === 0 ? <p className="py-16 text-center text-sm text-ink-muted">Nenhum post com #{tag} ainda.</p> : <PostGrid posts={posts} />}
      </div>
    </div>
  );
}
