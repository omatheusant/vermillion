import Link from "next/link";
import { notFound } from "next/navigation";
import { StoryComposer } from "@/components/darkgram/story-composer";
import { getDarkgramContext } from "@/lib/darkgram";

export const metadata = { title: "Novo story" };

export default async function NovoStoryPage() {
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
  return (
    <div>
      <h1 className="mb-6 font-display text-3xl text-foreground">Novo story</h1>
      <StoryComposer profile={ctx.active} />
    </div>
  );
}
