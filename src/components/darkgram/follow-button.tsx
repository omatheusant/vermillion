"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { toggleFollowAction } from "@/lib/darkgram-actions";

export function FollowButton({ profileId, following, size = "sm" }: { profileId: string; following: boolean; size?: "sm" | "default" }) {
  const router = useRouter();
  const [state, setState] = useOptimistic(following);
  const [, startTransition] = useTransition();

  return (
    <Button
      type="button"
      size={size}
      variant={state ? "outline" : "default"}
      aria-pressed={state}
      onClick={() =>
        startTransition(async () => {
          setState(!state);
          await toggleFollowAction(profileId, !state);
          router.refresh();
        })
      }
    >
      {state ? "Seguindo" : "Seguir"}
    </Button>
  );
}
