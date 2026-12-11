import { Ghost } from "lucide-react";
import { Button } from "@/components/ui/button";

export default async function ConselhoNpcsPage() {
  return (
    <div>
      <h1 className="font-display text-4xl font-medium text-foreground md:text-5xl">NPCs</h1>
      <p className="mt-2 text-sm text-ink-muted">Figurantes e antagonistas da crônica, geridos direto pela staff.</p>

      <div className="mt-8 flex flex-col items-center gap-4 rounded-sm border border-dashed border-border px-6 py-20 text-center">
        <Ghost className="size-8 text-ink-muted" aria-hidden="true" />
        <p className="max-w-md text-sm text-ink-muted">
          Em breve o Conselho vai poder criar e manter NPCs aqui, com um formulário bem mais simples que o Abraço do
          jogador — sem wizard de 9 etapas, só o essencial para mestrar.
        </p>
        <Button type="button" disabled>
          Criar NPC
        </Button>
        <p className="font-badge text-[0.6rem] uppercase tracking-[0.1em] text-ink-muted/60">Em construção</p>
      </div>
    </div>
  );
}
