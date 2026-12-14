import Link from "next/link";
import { getRequestUser } from "@/lib/supabase/server";

const linkClass =
  "inline-flex h-9 items-center rounded-sm border px-4 font-badge text-[0.7rem] uppercase tracking-[0.14em] transition-colors";

/**
 * Ação do topo nas páginas públicas: "Entrar" para visitantes e atalho
 * para o Grimório para quem já tem sessão (antes, quem estava logado via
 * a galeria pública sem caminho de volta).
 */
export async function PublicActions() {
  const user = await getRequestUser();

  if (user) {
    return (
      <Link
        href="/app/personagens"
        className={`${linkClass} border-ornament-gold/50 text-ornament-gold hover:border-ornament-gold hover:text-ink-ivory`}
      >
        Meu Grimório
      </Link>
    );
  }

  return (
    <Link
      href="/entrar"
      className={`${linkClass} border-border text-ink-muted hover:border-ornament-gold/60 hover:text-foreground`}
    >
      Entrar
    </Link>
  );
}
