"use client";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { changeNight } from "@/lib/night-actions";
import type { Fields } from "@/lib/night";

export function useChange() {
  const router = useRouter();
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function save(action: string, values: Fields) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      const result = await changeNight(action, values);
      if (result) {
        router.refresh();
        return result;
      }
      setError("Não foi possível salvar. Confira os dados e suas permissões.");
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return { save, pending, notice: error ? <p role="alert">{error}</p> : null };
}
export function Face({ photo, name }: { photo?: string | null; name?: string }) {
  return photo ? (
    // eslint-disable-next-line @next/next/no-img-element -- Imagens assinadas e temporárias.
    <img className="face" src={photo} alt="" />
  ) : (
    <span className="face initials" aria-hidden>
      {name?.trim().slice(0, 1).toUpperCase()}
    </span>
  );
}
