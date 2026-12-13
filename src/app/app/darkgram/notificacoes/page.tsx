import { DarkVideo } from "@/components/darkgram/video";
import { videoPath } from "@/lib/darkgram-media";
import { Network } from "@/components/darkgram/network";
import { getNetwork } from "@/lib/darkgram";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DarkgramAvatar } from "@/components/darkgram/darkgram-avatar";
import { FollowButton } from "@/components/darkgram/follow-button";
import { MarkNotificationsRead } from "@/components/darkgram/mark-notifications-read";
import { getDarkgramContext, getNotifications } from "@/lib/darkgram";
import { relativeTime } from "@/lib/darkgram-types";
import { cn } from "@/lib/utils";

export const metadata = { title: "Notificações" };

const VERB = {
  request: "solicitou seguir você",
  accepted: "aceitou sua solicitação",
  like: "curtiu seu post",
  comment: "comentou:",
  follow: "começou a seguir você",
  mention: "mencionou você",
  tag: "marcou você numa foto",
} as const;

/** Notificações do perfil ativo. Abrir a página marca tudo como lido. */
export default async function NotificacoesPage() {
  const ctx = await getDarkgramContext();
  if (!ctx) notFound();
  if (!ctx.active) {
    return <p className="py-16 text-center text-sm text-ink-muted">Crie o perfil do seu personagem para receber notificações.</p>;
  }
  const network = await getNetwork(ctx);
  const raw = await getNotifications(ctx);
  const notifications = raw.filter((n) => n.kind !== "request");
  const { data: following } = await ctx.supabase.from("social_follows").select("followed_id").eq("follower_id", ctx.active.id);
  const followed = new Set((following ?? []).map((f) => f.followed_id));
  const hasUnread = raw.some((n) => !n.read);

  return (
    <div className="mx-auto max-w-xl">
      {hasUnread ? <MarkNotificationsRead /> : null}
      <h1 className="font-display text-3xl text-foreground">Notificações</h1>
      <p className="mt-1 text-sm text-ink-muted">
        De @{ctx.active.handle}. Trocando o perfil em “Postando como…”, aparecem as do outro perfil.
      </p>

      {network.pending.length > 0 && <Network profile={ctx.active} network={network} requestsOnly />}
      {notifications.length === 0 ? (
        network.pending.length ? null : (
          <p className="mt-8 rounded-sm border border-dashed border-border/70 px-6 py-14 text-center text-sm text-ink-muted">
            Nada por aqui ainda. Curtidas, comentários e novos seguidores aparecem nesta lista.
          </p>
        )
      ) : (
        <ul className="mt-6 divide-y divide-border/40 rounded-sm border border-border/70 bg-background/75 backdrop-blur-md">
          {notifications.map((n) => {
            const href = n.postId ? `/app/darkgram/p/${n.postId}` : `/app/darkgram/u/${n.actor.handle}`;
            return (
              <li key={n.id} className={cn("flex items-center gap-3 px-4 py-3", !n.read && "bg-ornament-gold/[0.06]")}>
                <Link href={`/app/darkgram/u/${n.actor.handle}`} className="shrink-0">
                  <DarkgramAvatar profile={n.actor} size="sm" />
                </Link>
                <Link href={href} className="min-w-0 flex-1 text-sm leading-snug">
                  <span className="font-medium text-foreground">{n.actor.handle}</span>{" "}
                  <span className="text-ink-ivory/80">{VERB[n.kind]}</span>
                  {(n.kind === "comment" || n.kind === "mention") && n.commentPreview ? (
                    <span className="text-ink-ivory/80"> {n.commentPreview.slice(0, 90)}</span>
                  ) : null}
                  <span className="ml-1.5 text-xs text-ink-muted">{relativeTime(n.createdAt)}</span>
                </Link>
                {n.postThumb ? (
                  <Link href={href} className="relative size-11 shrink-0">
                    {videoPath(n.postThumb) ? (
                      <DarkVideo src={n.postThumb} preview />
                    ) : (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={n.postThumb} alt="" className="size-11 rounded-[2px] object-cover" />
                      </>
                    )}
                  </Link>
                ) : n.kind === "follow" && !ctx.active!.memorial ? (
                  <FollowButton profileId={n.actor.id} following={followed.has(n.actor.id)} />
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
