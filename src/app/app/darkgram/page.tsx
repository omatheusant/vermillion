import { compactCount } from "@/components/darkgram/compact-count";
import { OrnateFrame } from "@/components/vermillion/ornate-frame";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { PostCard } from "@/components/darkgram/post-card";
import { DarkgramAvatar } from "@/components/darkgram/darkgram-avatar";
import { FollowButton } from "@/components/darkgram/follow-button";
import { getDarkgramContext, getFeed, getProfileCounts, getStoryGroups, searchProfiles } from "@/lib/darkgram";
import { StoryTray } from "@/components/darkgram/story-tray";

export default async function DarkgramFeedPage({ searchParams }: { searchParams: Promise<{ antes?: string }> }) {
  const ctx = await getDarkgramContext();
  if (!ctx) notFound();
  const { antes } = await searchParams;
  const before = typeof antes === "string" && !Number.isNaN(Date.parse(antes.split("|")[0])) ? antes : undefined;

  // Tudo independente entre si: uma rodada só (antes, as contagens do
  // perfil vinham em fila depois do feed).
  const [{ posts, nextCursor, following }, everyone, followedIds, storyGroups, stats, postCount] = await Promise.all([
    getFeed(ctx, before),
    searchProfiles(ctx, ""),
    ctx.active
      ? ctx.supabase
          .from("social_follows")
          .select("followed_id")
          .eq("follower_id", ctx.active.id)
          .then((r) => new Set((r.data ?? []).map((f) => f.followed_id)))
      : Promise.resolve(new Set<string>()),
    before ? Promise.resolve([]) : getStoryGroups(ctx),
    ctx.active ? getProfileCounts(ctx, ctx.active.id) : Promise.resolve(null),
    ctx.active
      ? ctx.supabase.rpc("dg_post_count", { author: ctx.active.id }).then((r) => r.data)
      : Promise.resolve(null),
  ]);
  const suggestions = everyone.filter((p) => p.id !== ctx.active?.id && !followedIds.has(p.id) && !p.memorial).slice(0, 6);
  const canInteract = !!ctx.active && !ctx.active.memorial;

  return (
    <div className="dg-feed grid gap-8">
      <div className="min-w-0 space-y-6">
        {!before ? <StoryTray groups={storyGroups} active={ctx.active} canPost={canInteract} /> : null}
        {!ctx.active ? <Onboarding pending={ctx.pendingCharacters} isStaff={ctx.isStaff} /> : null}

        {ctx.active && !following && posts.length > 0 ? (
          <p className="rounded-sm border border-border/60 bg-surface-wine/40 px-4 py-3 text-sm text-ink-muted">
            Você ainda não segue ninguém, então o feed mostra os posts disponíveis na crônica.
          </p>
        ) : null}

        {posts.length === 0 ? (
          <div className="rounded-sm border border-dashed border-border/70 px-6 py-16 text-center">
            <p className="font-display text-2xl text-foreground">A noite ainda está em silêncio</p>
            <p className="mt-2 text-sm text-ink-muted">Nenhum post por aqui ainda.</p>
            {canInteract ? (
              <Button asChild className="mt-6">
                <Link href="/app/darkgram/novo">Fazer o primeiro post</Link>
              </Button>
            ) : null}
          </div>
        ) : (
          posts.map((post, i) => <PostCard key={post.id} post={post} canInteract={canInteract} priority={i === 0} />)
        )}

        {nextCursor ? (
          <div className="text-center">
            <Button asChild variant="outline">
              <Link href={`/app/darkgram?antes=${encodeURIComponent(nextCursor)}`}>Ver posts mais antigos</Link>
            </Button>
          </div>
        ) : null}
        {before ? (
          <div className="text-center">
            <Link href="/app/darkgram" className="link-gilded text-sm text-ink-muted">
              Voltar ao topo do feed
            </Link>
          </div>
        ) : null}
      </div>

      <aside className="hidden space-y-6 lg:block lg:sticky lg:top-24 lg:self-start">
        {ctx.active ? (
          <Link href={`/app/darkgram/u/${ctx.active.handle}`} className="dg-panel">
            <DarkgramAvatar profile={ctx.active} size="lg" />
            <span className="min-w-0">
              <span className="block truncate text-sm text-foreground">{ctx.active.displayName}</span>
              <span className="block truncate text-xs text-ink-muted">@{ctx.active.handle}</span>
            </span>
            {stats && (
              <div className="dg-stats">
                {[
                  ["Posts", postCount],
                  ["Seguidores", compactCount(stats.followers)],
                  ["Seguindo", compactCount(stats.following)],
                ].map(([label, n]) => (
                  <span key={label}>
                    {n}
                    <small>{label}</small>
                  </span>
                ))}
              </div>
            )}
            <OrnateFrame size="sm" className="m-1 opacity-80" />
          </Link>
        ) : null}

        {suggestions.length > 0 ? (
          <section aria-labelledby="sugestoes">
            <h2 id="sugestoes" className="font-badge text-[0.65rem] uppercase tracking-[0.12em] text-ink-muted">
              Quem seguir{" "}
              <Link href="/app/darkgram/explorar" className="float-right text-red-400">
                Ver todos
              </Link>
            </h2>
            <ul className="mt-3 space-y-3">
              {suggestions.map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <Link href={`/app/darkgram/u/${p.handle}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <DarkgramAvatar profile={p} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-foreground">{p.displayName}</span>
                      <span className="block truncate text-xs text-ink-muted">{p.subtitle ?? `@${p.handle}`}</span>
                    </span>
                  </Link>
                  {canInteract ? <FollowButton profileId={p.id} following={false} /> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </aside>
    </div>
  );
}

function Onboarding({ pending, isStaff }: { pending: { id: string; name: string }[]; isStaff: boolean }) {
  return (
    <div className="rounded-sm border border-ornament-gold/40 bg-surface-wine/40 px-5 py-5">
      <p className="font-display text-2xl text-foreground">Entre no Darkgram</p>
      {pending.length > 0 ? (
        <>
          <p className="mt-2 text-sm text-ink-muted">
            Crie o perfil de {pending.length === 1 ? pending[0].name : "um dos seus personagens"} para postar, curtir, comentar e
            seguir.
          </p>
          <Button asChild className="mt-4" size="sm">
            <Link href="/app/darkgram/perfil">Criar perfil</Link>
          </Button>
        </>
      ) : (
        <p className="mt-2 text-sm text-ink-muted">
          {isStaff
            ? "Crie perfis para NPCs, estabelecimentos e outros."
            : "Assim que o Conselho aprovar o seu personagem, você cria o perfil dele aqui. Por enquanto dá para ver o que a cidade está postando."}
        </p>
      )}
      {isStaff ? (
        <Button asChild variant="outline" className="mt-4 ml-2" size="sm">
          <Link href="/app/darkgram/perfil">Gerenciar perfis</Link>
        </Button>
      ) : null}
    </div>
  );
}
