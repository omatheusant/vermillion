import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Search } from "lucide-react";
import { DarkgramAvatar } from "@/components/darkgram/darkgram-avatar";
import { PostGrid } from "@/components/darkgram/post-grid";
import { getDarkgramContext, getExplore, getTrendingTags, searchProfiles } from "@/lib/darkgram";
import { fieldInputClassName } from "@/components/vermillion/form-field";
import { cn } from "@/lib/utils";

export const metadata = { title: "Explorar" };

export default async function ExplorarPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const ctx = await getDarkgramContext();
  if (!ctx) notFound();
  const { q = "" } = await searchParams;
  const query = q.trim().slice(0, 60);
  // "#tag" na busca abre a página da tag.
  const tagQuery = query.match(/^#([\p{L}\p{N}_]{1,50})$/u);
  if (tagQuery) redirect(`/app/darkgram/tag/${encodeURIComponent(tagQuery[1].toLowerCase())}`);

  const [profiles, posts, trending] = await Promise.all([
    query ? searchProfiles(ctx, query) : Promise.resolve([]),
    query ? Promise.resolve([]) : getExplore(ctx),
    query ? Promise.resolve([]) : getTrendingTags(ctx),
  ]);

  return (
    <div className="mx-auto max-w-[935px]">
      <form action="/app/darkgram/explorar" role="search" className="relative mx-auto max-w-md">
        <label htmlFor="busca" className="sr-only">
          Buscar perfis por nome ou @
        </label>
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" />
        <input id="busca" name="q" type="search" defaultValue={query} placeholder="Buscar perfis por nome, @ ou #tag" className={cn(fieldInputClassName, "pl-9")} />
      </form>

      {query ? (
        <section aria-label="Perfis encontrados" className="mx-auto mt-8 max-w-md">
          {profiles.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-muted">Nenhum perfil com “{query}”.</p>
          ) : (
            <ul className="divide-y divide-border/40">
              {profiles.map((p) => (
                <li key={p.id}>
                  <Link href={`/app/darkgram/u/${p.handle}`} className="flex items-center gap-3 py-3 transition-colors hover:text-foreground">
                    <DarkgramAvatar profile={p} size="md" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-foreground">{p.displayName}</span>
                      <span className="block truncate text-xs text-ink-muted">
                        @{p.handle}
                        {p.subtitle ? ` · ${p.subtitle}` : ""}
                        {p.memorial ? " · em memória" : ""}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <div className="mt-8">
          {trending.length > 0 ? (
            <nav aria-label="Tags em alta" className="mb-6">
              <p className="font-badge text-[0.65rem] uppercase tracking-[0.12em] text-ink-muted">Em alta</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {trending.map((t) => (
                  <li key={t.tag}>
                    <Link
                      href={`/app/darkgram/tag/${encodeURIComponent(t.tag)}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-sm text-foreground transition-colors hover:border-ornament-gold/50"
                    >
                      <span className="text-ornament-gold">#</span>
                      {t.tag}
                      <span className="text-xs text-ink-muted tabular">{t.posts}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
          {posts.length === 0 ? (
            <p className="py-16 text-center text-sm text-ink-muted">Nenhum post na crônica ainda.</p>
          ) : (
            <PostGrid posts={posts} />
          )}
        </div>
      )}
    </div>
  );
}
