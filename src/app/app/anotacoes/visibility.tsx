"use client";

import { Globe, Lock } from "lucide-react";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type Visibility = { enabled: boolean; eligible: boolean };

export function DiaryVisibility({ pc, initial }: { pc: string; initial: Visibility | null }) {
  const [status, setStatus] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function toggle() {
    if (!status) return;
    if (
      !status.enabled &&
      !confirm(
        "Publicar o diário inteiro em Os Condenados? Qualquer pessoa poderá ler todas as anotações atuais e futuras, inclusive imagens, enquanto o personagem e o diário forem públicos.",
      )
    )
      return;
    setPending(true);
    setError(false);
    try {
      const { data } = await createClient().rpc("vm_journal_visibility", {
        op: status.enabled ? "hide" : "publish",
        p: { pc },
      });
      if (!data) throw new Error();
      setStatus(data as Visibility);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        disabled={pending || !status || (!status.enabled && !status.eligible)}
        onClick={toggle}
        aria-pressed={status?.enabled}
      >
        {status?.enabled ? <Globe /> : <Lock />}
        {!status
          ? "Visibilidade indisponível"
          : status.enabled
            ? "Diário público · Tornar privado"
            : "Diário privado · Publicar"}
      </button>
      {status && !status.eligible && (
        <small>O diário só fica visível em um perfil público de Os Condenados.</small>
      )}
      {error && <small role="alert">Falha ao alterar a visibilidade. Tente novamente.</small>}
    </>
  );
}
