"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { DarkgramAvatar } from "@/components/darkgram/darkgram-avatar";
import { StoryViewer } from "@/components/darkgram/story-viewer";
import type { DarkgramProfile, DarkgramStoryGroup } from "@/lib/darkgram-types";
import { cn } from "@/lib/utils";

export function StoryRing({
  allSeen,
  children,
  className,
  close = false,
}: {
  close?: boolean;
  allSeen?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full p-[2.5px]",
        allSeen === undefined ? "" : allSeen ? "dg-seen" : close ? "dg-blue" : "dg-red",
        className,
      )}
    >
      <span className="inline-flex rounded-full bg-background p-[2px]">{children}</span>
    </span>
  );
}

/** Bandeja de stories no topo do feed. */
export function StoryTray({
  groups,
  active,
  canPost,
}: {
  groups: DarkgramStoryGroup[];
  active: DarkgramProfile | null;
  canPost: boolean;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const ownHasStory = !!active && groups[0]?.profile.id === active.id;
  if (groups.length === 0 && !canPost) return null;

  return (
    <div className="dg-tray -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-4 pb-1">
        {canPost && active && !ownHasStory ? (
          <li>
            <Link href="/app/darkgram/story/novo" className="flex w-[4.5rem] flex-col items-center gap-1.5 text-center">
              <span className="relative">
                <StoryRing>
                  <DarkgramAvatar profile={active} size="lg" className="size-16" />
                </StoryRing>
                <span className="absolute right-0 bottom-0 inline-flex size-6 items-center justify-center rounded-full border-2 border-background bg-[#990019] text-white">
                  <Plus className="size-3.5" strokeWidth={3} aria-hidden="true" />
                </span>
              </span>
              <span className="w-full truncate text-xs text-ink-muted">Seu story</span>
            </Link>
          </li>
        ) : null}
        {groups.map((g, i) => (
          <li key={g.profile.id} className="relative">
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="flex w-[4.5rem] flex-col items-center gap-1.5 text-center"
            >
              <StoryRing allSeen={g.allSeen} close={g.stories.some((s) => s.closeOnly && !s.seen)}>
                <DarkgramAvatar profile={g.profile} size="lg" className="size-16" />
              </StoryRing>
              <span className={cn("w-full truncate text-xs", g.allSeen ? "text-ink-muted" : "text-foreground")}>
                {g.profile.id === active?.id ? "Seu story" : "@" + g.profile.handle}
              </span>
            </button>
            {g.profile.id === active?.id && canPost ? (
              <Link
                href="/app/darkgram/story/novo"
                aria-label="Adicionar outro story"
                className="absolute top-12 right-1 inline-flex size-6 items-center justify-center rounded-full border-2 border-background bg-[#990019] text-white"
              >
                <Plus className="size-3.5" strokeWidth={3} />
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
      {open !== null ? (
        <StoryViewer groups={groups} startGroup={open} canInteract={!!active && !active.memorial} onClose={() => setOpen(null)} />
      ) : null}
    </div>
  );
}

/** Avatar do perfil com anel; clicar abre os stories dele. */
export function ProfileStoryAvatar({
  group,
  profile,
  canInteract,
  children,
}: {
  group: DarkgramStoryGroup | null;
  profile: DarkgramProfile;
  canInteract: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  if (!group) return <>{children}</>;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Ver stories de @${profile.handle}`}
        className="mx-auto rounded-full sm:mx-0"
      >
        <StoryRing allSeen={group.allSeen} close={group.stories.some((s) => s.closeOnly && !s.seen)}>
          {children}
        </StoryRing>
      </button>
      {open ? <StoryViewer groups={[group]} startGroup={0} canInteract={canInteract} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
