"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";
import { setNpcProfileCountsAction } from "@/lib/darkgram-actions";
import { MAX_EXTRA_COUNT } from "@/lib/darkgram-types";
import { cn } from "@/lib/utils";

const digits = (v: string) => v.replace(/\D/g, "").slice(0, 7);

/**
 * Seguidores e seguindo "de cenário" de um perfil de NPC (só staff). O
 * narrador digita o total exibido; seguidores reais somam por cima depois.
 */
export function NpcCountsForm({
  profileId,
  followers,
  following,
  realFollowers,
  realFollowing,
}: {
  profileId: string;
  followers: number;
  following: number;
  realFollowers: number;
  realFollowing: number;
}) {
  const router = useRouter();
  const id = useId();
  const [followersValue, setFollowersValue] = useState(String(followers));
  const [followingValue, setFollowingValue] = useState(String(following));
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string }>();
  const [isPending, startTransition] = useTransition();
  const changed = followersValue !== String(followers) || followingValue !== String(following);

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setFeedback(undefined);
        startTransition(async () => {
          const result = await setNpcProfileCountsAction(profileId, {
            followers: Number(followersValue || 0),
            following: Number(followingValue || 0),
          });
          setFeedback(result.error ? { ok: false, text: result.error } : { ok: true, text: "Números salvos." });
          if (!result.error) router.refresh();
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Seguidores" htmlFor={`${id}-followers`}>
          <input
            id={`${id}-followers`}
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_EXTRA_COUNT}
            value={followersValue}
            onChange={(e) => setFollowersValue(digits(e.target.value))}
            className={cn(fieldInputClassName, "tabular")}
          />
          <p className="text-xs text-ink-muted">
            {realFollowers === 1 ? "1 é real" : `${realFollowers} são reais`}. O mínimo é esse.
          </p>
        </FormField>
        <FormField label="Seguindo" htmlFor={`${id}-following`}>
          <input
            id={`${id}-following`}
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_EXTRA_COUNT}
            value={followingValue}
            onChange={(e) => setFollowingValue(digits(e.target.value))}
            className={cn(fieldInputClassName, "tabular")}
          />
          <p className="text-xs text-ink-muted">
            {realFollowing === 1 ? "1 é real" : `${realFollowing} são reais`}. O mínimo é esse.
          </p>
        </FormField>
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" disabled={isPending || !changed}>
          {isPending ? "Salvando…" : "Salvar números"}
        </Button>
        {feedback ? (
          <p role="status" className={feedback.ok ? "text-sm text-ornament-gold" : "text-sm text-accent-crimson-bright"}>
            {feedback.text}
          </p>
        ) : null}
      </div>
    </form>
  );
}
