import Link from "next/link";
import { notFound } from "next/navigation";
import { PostCard } from "@/components/darkgram/post-card";
import { CommentSection } from "@/components/darkgram/comment-section";
import { PostLikesControl } from "@/components/darkgram/post-likes-control";
import { getDarkgramContext, getPost } from "@/lib/darkgram";

export const metadata = { title: "Post" };

/** Destino do link do Discord. */
export default async function DarkgramPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const ctx = await getDarkgramContext();
  if (!ctx) notFound();
  const result = await getPost(ctx, id);
  if (!result) notFound();

  return (
    <div className="mx-auto max-w-[940px]">
      <Link href="/app/darkgram" className="link-gilded text-sm text-ink-muted">
        Voltar ao feed
      </Link>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <PostCard post={result.post} canInteract={!!ctx.active && !ctx.active.memorial} showAllComments priority />
        <div className="space-y-4 lg:sticky lg:top-24">
          {ctx.isStaff && result.post.author.kind !== "character" ? (
            <PostLikesControl
              postId={result.post.id}
              likeCount={result.post.likeCount}
              realLikes={result.post.likeCount - result.post.extraLikes}
            />
          ) : null}
          <CommentSection postId={result.post.id} comments={result.comments} active={ctx.active} />
        </div>
      </div>
    </div>
  );
}
