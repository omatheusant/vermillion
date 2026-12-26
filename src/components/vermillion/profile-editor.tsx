"use client";

import { useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { saveProfileAction } from "@/lib/wizard-actions";
import { Button } from "@/components/ui/button";
import { fieldInputClassName } from "./form-field";

const StoryEditor = dynamic(() => import("./story-editor").then(m => m.StoryEditor));

export function ProfileEditor({ id, version, occupation, story }: { id:string; version:number; occupation:string; story:string }) {
  const [text,setText] = useState(story);
  const [open,setOpen] = useState(false);
  const [message,setMessage] = useState("");
  const [busy,start] = useTransition();
  return <details className="my-5" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer">Atualizar ocupação ou retirar história pública</summary>
    <form className="mt-4 space-y-4 text-sm" action={form => start(async () => {
      const result = await saveProfileAction(id, version, String(form.get("occupation")), text);
      setMessage(result.error ?? "Perfil atualizado.");
    })}>
      <label className="block">Ocupação<input className={fieldInputClassName} name="occupation" defaultValue={occupation} /></label>
      <p className="text-ink-muted">Na ficha pública, a ocupação e a história ficam visíveis até para visitantes sem login.</p>
      {open && <StoryEditor label="História pública" prompt="Deixe em branco para retirar o resumo." value={text} change={setText} />}
      <Button type="submit" disabled={busy}>Atualizar perfil</Button>
      <p role="status">{message}</p>
    </form>
  </details>;
}
