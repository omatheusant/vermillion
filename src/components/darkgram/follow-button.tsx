"use client";

import { useRouter } from "next/navigation";
import { Requested } from "./network";
import { useContext, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { toggleFollowAction } from "@/lib/darkgram-actions";

export function FollowButton({
  profileId,
  following,
  size = "sm",
}: {
  profileId: string;
  following: boolean;
  size?: "sm" | "default";
}) {
  const router = useRouter();
  const requested = useContext(Requested).includes(profileId);
  const state = following || requested;
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <>
      <Button
        disabled={pending}
        type="button"
        size={size}
        variant={state ? "outline" : "default"}
        aria-pressed={state}
        onClick={() =>
          startTransition(async () => {
            const result = await toggleFollowAction(profileId, !state);
            setError(result.error ?? "");
            router.refresh();
          })
        }
      >
        {requested ? "Solicitado" : following ? "Seguindo" : "Seguir"}
      </Button>
      {error && <span role="alert">{error}</span>}
    </>
  );
}
