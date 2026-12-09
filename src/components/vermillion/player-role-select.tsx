"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setMemberRoleAction } from "@/lib/council-actions";

export type MemberRole = "player" | "storyteller" | "admin";

const ROLE_LABELS: Record<MemberRole, string> = {
  player: "Jogador",
  storyteller: "Narrador",
  admin: "Admin",
};

/**
 * Controle de papel de um único membro — reaproveitado na tabela de
 * Jogadores e na página de detalhe. Só admin edita (a RPC set_member_role
 * recusa qualquer outro papel e nunca remove o último admin da crônica);
 * narrador vê o papel como texto.
 */
export function PlayerRoleSelect({
  chronicleId,
  userId,
  role,
  isAdmin,
}: {
  chronicleId: string;
  userId: string;
  role: MemberRole;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function handleChange(nextRole: MemberRole) {
    setError(undefined);
    startTransition(async () => {
      const result = await setMemberRoleAction(chronicleId, userId, nextRole);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  if (!isAdmin) {
    return <span className="font-badge text-xs uppercase tracking-[0.1em] text-ink-muted">{ROLE_LABELS[role]}</span>;
  }

  return (
    <div>
      <select
        value={role}
        disabled={isPending}
        onChange={(e) => handleChange(e.target.value as MemberRole)}
        className="rounded-sm border border-border bg-background px-2 py-1.5 text-sm text-foreground disabled:opacity-50"
      >
        {(Object.keys(ROLE_LABELS) as MemberRole[]).map((r) => (
          <option key={r} value={r}>
            {ROLE_LABELS[r]}
          </option>
        ))}
      </select>
      {error ? <p className="mt-1 text-xs text-accent-crimson-bright">{error}</p> : null}
    </div>
  );
}
