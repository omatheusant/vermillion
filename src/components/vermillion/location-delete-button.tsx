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
import { deleteLocationAction } from "@/lib/location-actions";

/** Apagar é definitivo: leva o local e as imagens; posts do Darkgram que o usavam ficam sem local. */
export function LocationDeleteButton({ locationId, name }: { locationId: string; name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteLocationAction(locationId);
      if (result.error) {
        setError(result.error);
        return;
      }
      setOpen(false);
      router.push("/app/conselho/locais");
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
            Some do Códice na hora e leva junto as imagens. Fotos do Darkgram marcadas aqui ficam sem local. Não dá para desfazer.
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
            {isPending ? "Apagando…" : "Apagar local"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
