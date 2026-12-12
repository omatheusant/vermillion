import Link from "next/link";
import { notFound } from "next/navigation";
import { PostComposer } from "@/components/darkgram/post-composer";
import { getDarkgramContext, getFollowingProfiles, getTaggableLocations } from "@/lib/darkgram";

export const metadata = { title: "Novo post" };

export default async function NovoPostPage() {
  const ctx = await getDarkgramContext();
  if (!ctx) notFound();

  if (!ctx.active || ctx.active.memorial) {
    return (
      <div className="rounded-sm border border-dashed border-border/70 px-6 py-16 text-center">
        <p className="font-display text-2xl text-foreground">Você ainda não tem um perfil para postar</p>
        <Link href="/app/darkgram/perfil" className="link-gilded mt-3 inline-block text-sm text-ink-muted">
          Criar perfil
        </Link>
      </div>
    );
  }

  const [following, locations] = await Promise.all([getFollowingProfiles(ctx), getTaggableLocations(ctx)]);

  return (
    <div>
      <h1 className="mb-6 font-display text-3xl text-foreground">Novo post</h1>
      <PostComposer profile={ctx.active} following={following} locations={locations} />
    </div>
  );
}
