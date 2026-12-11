import { signOutAction } from "@/lib/auth-actions";

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className="inline-flex h-9 items-center rounded-sm border border-border px-4 font-badge text-[0.7rem] uppercase tracking-[0.14em] text-ink-muted transition-colors hover:border-ornament-gold/60 hover:text-foreground"
      >
        Sair
      </button>
    </form>
  );
}
