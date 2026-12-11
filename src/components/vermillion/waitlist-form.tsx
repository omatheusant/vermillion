"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";
import { joinWaitlistAction, type WaitlistActionState } from "@/lib/waitlist-actions";

const initialState: WaitlistActionState = {};

export function WaitlistForm() {
  const [state, formAction, isPending] = useActionState(joinWaitlistAction, initialState);

  if (state.success) {
    return (
      <p className="rounded-sm border border-ornament-gold/40 bg-surface-wine/40 px-4 py-3 text-sm text-foreground">
        {state.success}
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <FormField label="Email" htmlFor="email">
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className={fieldInputClassName}
        />
      </FormField>

      <FormField label="Usuário do Discord" htmlFor="discordUsername">
        <input
          id="discordUsername"
          name="discordUsername"
          type="text"
          autoComplete="off"
          required
          minLength={2}
          maxLength={32}
          placeholder="ex.: fulano.vampiro"
          className={fieldInputClassName}
        />
        <p className="text-xs text-ink-muted">
          O nome de usuário exato do Discord (não o apelido do servidor) — é por ele que vamos te reconhecer quando
          você entrar.
        </p>
      </FormField>

      {state.error ? (
        <p role="alert" className="text-sm text-accent-crimson-bright">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" disabled={isPending} size="lg" className="mt-2 w-full">
        {isPending ? "Inscrevendo..." : "Entrar na lista de espera"}
      </Button>
    </form>
  );
}
