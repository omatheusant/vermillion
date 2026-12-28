import { compactCount } from "@/components/darkgram/compact-count";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { DarkgramAvatar } from "@/components/darkgram/darkgram-avatar";
import { FollowButton } from "@/components/darkgram/follow-button";
import { PostGrid } from "@/components/darkgram/post-grid";
import { getDarkgramContext, getProfileByHandle, getStoryGroups } from "@/lib/darkgram";
import { ProfileStoryAvatar } from "@/components/darkgram/story-tray";
import { ProfileReportButton } from "@/components/darkgram/profile-report-button";
import { ProfileMusic } from "@/components/darkgram/profile-music";
import { spotifyTrackUrl } from "@/lib/darkgram-spotify";

async function trackTitle(id: string): Promise<string | undefined> {
  try {
    const url = new URL("https://open.spotify.com/oembed");
    url.searchParams.set("url", spotifyTrackUrl(id));
    const response = await fetch(url, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(1500) });
    if (!response.ok) return;
    const { title } = await response.json();
    if (typeof title === "string") return title.trim();
  } catch {
    // O perfil continua acessível mesmo se os metadados do Spotify falharem.
    return;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const { handle } = await params;
  return { title: `@${decodeURIComponent(handle)}` };
}

export default async function DarkgramProfilePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const ctx = await getDarkgramContext();
  if (!ctx) notFound();
  const data = await getProfileByHandle(ctx, decodeURIComponent(handle));
  if (!data) notFound();
  const { profile, posts, followerCount, followingCount, isFollowing, isOwn, codexHref } = data;
  // Seguir depende do perfil ATIVO, não de "poder operar": a staff opera
  // todos os NPCs, e o Ren precisa conseguir seguir a Ivy.
  const canFollow = !!ctx.active && !ctx.active.memorial && profile.id !== ctx.active.id && !profile.memorial;
  const locked = profile.isPrivate && ctx.active?.id !== profile.id && !isFollowing;
  const trackId = locked ? null : data.spotifyTrackId;
  const [[storyGroup], title] = await Promise.all([
    getStoryGroups(ctx, profile.id),
    trackId ? trackTitle(trackId) : undefined,
  ]);

  return (
    <div className="mx-auto max-w-[935px]">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-12 sm:px-8">
        <ProfileStoryAvatar group={storyGroup ?? null} profile={profile} canInteract={!!ctx.active && !ctx.active.memorial}>
          <DarkgramAvatar profile={profile} size="xl" className="mx-auto sm:mx-0" />
        </ProfileStoryAvatar>
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap">
            <h1 className="truncate text-xl text-foreground">@{profile.handle}</h1>
            {profile.memorial ? (
              <span className="rounded-full border border-border px-2.5 py-1 font-badge text-[0.6rem] uppercase tracking-[0.12em] text-ink-muted">
                Em memória
              </span>
            ) : null}
            {isOwn && !profile.memorial ? (
              <Button asChild variant="outline" size="sm">
                <Link href={`/app/darkgram/perfil?editar=${profile.id}`}>Editar perfil</Link>
              </Button>
            ) : null}
            {canFollow ? <FollowButton profileId={profile.id} following={isFollowing} /> : null}
            {!isOwn ? <ProfileReportButton profileId={profile.id} /> : null}
          </div>

          <dl className="mt-5 flex justify-center gap-3 text-sm sm:gap-8 sm:justify-start">
            {[
              ["posts", data.postCount],
              ["seguidores", compactCount(followerCount)],
              ["seguindo", compactCount(followingCount)],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col gap-1.5 sm:flex-row">
                <dt className="sr-only">{label}</dt>
                <dd className="font-medium text-foreground tabular">{value}</dd>
                <span aria-hidden="true" className="text-ink-muted">
                  {label}
                </span>
              </div>
            ))}
          </dl>

          <div className="mt-4 text-sm">
            <p className="font-medium text-foreground">{profile.displayName}</p>
            {!locked && profile.subtitle ? <p className="wrap-anywhere text-ink-muted">{profile.subtitle}</p> : null}
            {profile.bio ? <p className="mt-1.5 whitespace-pre-line text-ink-ivory/85">{profile.bio}</p> : null}
            {trackId ? <ProfileMusic key={trackId} trackId={trackId} title={title} /> : null}
            {codexHref ? (
              <Link href={codexHref} className="link-gilded mt-2 inline-block text-ornament-gold">
                Ver no Códice
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      <div className="mt-10 border-t border-border/60 pt-6">
        {locked ? (
          <div className="py-12 text-center">
            <h2>Esta conta é privada.</h2>
            <p>Envie uma solicitação para acompanhar as publicações e stories deste personagem.</p>
          </div>
        ) : posts.length === 0 ? (
          <p className="py-16 text-center text-sm text-ink-muted">
            {isOwn ? "Seu primeiro post vai aparecer aqui." : "Nenhum post ainda."}
          </p>
        ) : (
          <PostGrid posts={posts} showPins />
        )}
      </div>
    </div>
  );
}
