"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { cropAndResizeToPortrait, type PortraitFrame } from "@/lib/image-crop";
import { detectImageType, MAX_PORTRAIT_BYTES } from "@/lib/media";
import { saveClanPortrait } from "./actions";

const center = { x: 50, y: 50, zoom: 1 };

function Portrait({ name, src, frame = center }: { name: string; src: string | null; frame?: PortraitFrame }) {
  const position = `${frame.x}% ${frame.y}%`;
  return (
    <div className="relative grid aspect-[3/4] w-full place-items-center overflow-hidden rounded-[50%] border border-[#c0c0c0] bg-radial from-[#50000d] to-black shadow-[0_0_24px_#78001455]">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- prévia local ou imagem pública do Storage
        <img src={src} alt={`Retrato de ${name}`} className="absolute inset-0 size-full object-cover"
          style={{ objectPosition: position, transformOrigin: position, transform: `scale(${frame.zoom})` }} />
      ) : <span aria-hidden="true" className="text-3xl text-[#ddd]">{name[0]}</span>}
    </div>
  );
}

export function ClanPortraitEditor({ id, name, src }: { id: string; name: string; src: string | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [image, setImage] = useState<{ file: File; url: string }>();
  const [frame, setFrame] = useState(center);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => () => {
    if (image) URL.revokeObjectURL(image.url);
  }, [image]);

  function choose(file: File) {
    setImage(undefined);
    setError("");
    setFrame(center);
    start(async () => {
      try {
        if (file.size > MAX_PORTRAIT_BYTES) return setError("A imagem deve ter até 8 MB.");
        const signature = new Uint8Array(await file.slice(0, 12).arrayBuffer());
        if (!detectImageType(signature)) return setError("Escolha um JPEG, PNG ou WebP.");
        const bitmap = await createImageBitmap(file);
        bitmap.close();
        setImage({ file, url: URL.createObjectURL(file) });
      } catch {
        setError("Não foi possível abrir a imagem.");
      }
    });
  }

  function submit(remove: boolean) {
    if (remove && !window.confirm(`Remover o retrato de ${name} e voltar à inicial?`)) return;
    setError("");
    start(async () => {
      try {
        const data = new FormData();
        if (remove) {
          data.set("remove", "true");
        } else {
          let file = image?.file;
          if (!file && src) {
            const response = await fetch(src);
            if (!response.ok) throw new Error();
            file = new File([await response.blob()], "retrato.jpg", { type: "image/jpeg" });
          }
          if (!file) return setError("Escolha uma foto.");
          data.set("portrait", await cropAndResizeToPortrait(file, frame), "retrato.jpg");
        }
        const result = await saveClanPortrait(id, data);
        if (result.error) return setError(result.error);
        dialog.current?.close();
        setMessage(remove ? "Foto removida." : "Foto salva.");
      } catch {
        setError("Não foi possível processar a foto. Tente novamente.");
      }
    });
  }

  const preview = image?.url ?? src;
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-black/70 p-4">
      <div className="w-14"><Portrait name={name} src={src} /></div>
      <div className="flex-1">
        <h2 className="text-base">{name}</h2>
        <p role="status" className="text-xs text-ink-muted">{message}</p>
      </div>
      <Button type="button" size="sm" variant="outline" aria-label={`${src ? "Editar" : "Adicionar"} foto de ${name}`}
        onClick={() => { setMessage(""); dialog.current?.showModal(); }}>
        {src ? "Editar foto" : "Adicionar foto"}
      </Button>
      <dialog ref={dialog} aria-label={`Retrato de ${name}`}
        className="m-auto max-h-[90dvh] w-[min(94vw,28rem)] overflow-y-auto rounded-xl border border-border bg-black p-6 text-foreground backdrop:bg-black/85"
        onCancel={(e) => { if (pending) e.preventDefault(); }}
        onClose={(e) => {
          e.currentTarget.querySelector("form")?.reset();
          setImage(undefined);
          setFrame(center);
          setError("");
        }}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(false); }}>
          <h2 className="text-center text-xl">{name}</h2>
          <div className="mx-auto w-[min(10rem,23vh)]"><Portrait name={name} src={preview} frame={frame} /></div>
          <label className="block text-sm">
            {src ? "Substituir foto" : "Escolher foto"} · JPEG, PNG ou WebP até 8 MB
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={pending}
              className="mt-2 block w-full text-xs file:mr-3 file:rounded file:border file:border-border file:px-3 file:py-2"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) choose(file);
              }} />
          </label>
          {preview && (
            <fieldset disabled={pending} className="space-y-2 text-sm">
              {(["zoom", "x", "y"] as const).map((key) => (
                <label key={key} className="flex items-center justify-between gap-3">
                  {{ zoom: "Zoom", x: "Horizontal", y: "Vertical" }[key]}
                  <input type="range" className="w-3/5 accent-[#ce1537]"
                    min={key === "zoom" ? 1 : 0} max={key === "zoom" ? 4 : 100}
                    step={key === "zoom" ? .01 : 1} value={frame[key]}
                    onChange={(e) => setFrame({ ...frame, [key]: e.target.valueAsNumber })} />
                </label>
              ))}
              <p className="text-xs text-ink-muted">Só o recorte será salvo. Para ampliar a área depois, selecione o original novamente.</p>
            </fieldset>
          )}
          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={pending || !preview || (!image && frame === center)}>Salvar foto</Button>
            {src && <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => submit(true)}>Remover foto</Button>}
            <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => dialog.current?.close()}>Cancelar</Button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
