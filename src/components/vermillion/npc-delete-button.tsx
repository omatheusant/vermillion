"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { deleteNpcAction } from "@/lib/npc-actions";

/** Apagar é definitivo: leva verbete, seções privadas, notas e imagens. */
export function NpcDeleteButton({ npcId, name }: { npcId: string; name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteNpcAction(npcId);
      if (result.error) {
        setError(result.error);
        return;
      }
      setOpen(false);
      router.push("/app/conselho/npcs");
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="text-accent-crimson-bright hover:text-accent-crimson-bright">
          <Trash2 className="size-3.5" /> Apagar
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Apagar {name}?</DialogTitle>
          <DialogDescription>
            Some do Códice na hora e leva junto as seções dos narradores, todas as notas e as imagens. Não dá para
            desfazer.
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <p role="alert" className="text-sm text-accent-crimson-bright">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="ghost" size="sm">
              Manter
            </Button>
          </DialogClose>
          <Button type="button" variant="destructive" size="sm" onClick={handleDelete} disabled={isPending}>
            {isPending ? "Apagando…" : "Apagar NPC"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
