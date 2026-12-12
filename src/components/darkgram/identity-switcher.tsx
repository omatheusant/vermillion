"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, ChevronDown, UserRoundPlus } from "lucide-react";
import { DarkgramAvatar } from "@/components/darkgram/darkgram-avatar";
import { setActiveProfileAction } from "@/lib/darkgram-actions";
import type { DarkgramProfile } from "@/lib/darkgram-types";
import { cn } from "@/lib/utils";

/**
 * "Postando como…": troca o perfil ativo, como alternar contas no
 * Instagram. Jogador vê o seu personagem; narrador vê também os NPCs.
 * Sempre abre (mesmo com um perfil só): é o caminho para a página de
 * perfis, onde o narrador cria os de NPC.
 */
export function IdentitySwitcher({
  actable,
  active,
  isStaff,
}: {
  actable: DarkgramProfile[];
  active: DarkgramProfile;
  isStaff: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 rounded-sm border border-border px-2.5 py-1.5 text-sm transition-colors hover:border-ornament-gold/50"
      >
        <DarkgramAvatar profile={active} size="xs" />
        <span className="hidden max-w-36 truncate sm:inline">@{active.handle}</span>
        <ChevronDown className="size-3.5 text-ink-muted" aria-hidden="true" />
      </button>
      {open ? (
        <>
          <button type="button" aria-label="Fechar" className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} />
          <ul
            role="listbox"
            aria-label="Postar como"
            className="absolute right-0 z-50 mt-2 max-h-80 w-72 overflow-y-auto rounded-sm border border-border bg-surface-ebony/95 p-1 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.9)] backdrop-blur-md"
          >
            <li className="px-3 pt-2 pb-1 font-badge text-[0.6rem] uppercase tracking-[0.12em] text-ink-muted">Postar como</li>
            {actable.map((p) => {
              const selected = p.id === active.id;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    disabled={isPending}
                    onClick={() => {
                      setOpen(false);
                      if (selected) return;
                      startTransition(async () => {
                        await setActiveProfileAction(p.id);
                        router.refresh();
                      });
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left transition-colors hover:bg-surface-wine",
                      selected && "bg-surface-wine/60",
                    )}
                  >
                    <DarkgramAvatar profile={p} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-foreground">{p.displayName}</span>
                      <span className="block truncate text-xs text-ink-muted">
                        @{p.handle}
                        {p.kind === "npc" ? " · NPC" : ""}
                      </span>
                    </span>
                    {selected ? <Check className="size-4 text-ornament-gold" aria-hidden="true" /> : null}
                  </button>
                </li>
              );
            })}
            <li className="mt-1 border-t border-border/60 pt-1">
              <Link
                href="/app/darkgram/perfil"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-surface-wine hover:text-foreground"
              >
                <UserRoundPlus className="size-4" aria-hidden="true" />
                {isStaff ? "Gerenciar perfis e NPCs" : "Gerenciar perfis"}
              </Link>
            </li>
          </ul>
        </>
      ) : null}
    </div>
  );
}
