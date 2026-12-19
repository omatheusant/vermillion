"use client";

import { useState, useTransition } from "react";
import { saveProfileAction } from "@/lib/wizard-actions";
import { Button } from "@/components/ui/button";
import { fieldInputClassName } from "./form-field";

export function ProfileEditor({ id, version, occupation, story }: { id:string; version:number; occupation:string; story:string }) {
  const [message,setMessage] = useState("");
  const [busy,start] = useTransition();
  return <details className="my-5">
    <summary className="cursor-pointer">Atualizar ocupação ou retirar história pública</summary>
    <form className="mt-4 space-y-4 text-sm" action={form => start(async () => {
      const result = await saveProfileAction(id, version, String(form.get("occupation")), String(form.get("story")));
      setMessage(result.error ?? "Perfil atualizado.");
    })}>
      <label className="block">Ocupação<input className={fieldInputClassName} name="occupation" defaultValue={occupation} /></label>
      <label className="block">História pública · deixe em branco para retirar o resumo
        <textarea rows={5} name="story" className={fieldInputClassName} defaultValue={story} />
      </label>
      <Button type="submit" disabled={busy}>Atualizar perfil</Button>
      <p role="status">{message}</p>
    </form>
  </details>;
}
