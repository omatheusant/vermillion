"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, LoaderCircle, UserRound } from "lucide-react";
import { uploadCharacterPortraitAction } from "@/lib/media-actions";
import { cropAndResizeToPortrait } from "@/lib/image-crop";

/**
 * Upload de retrato do personagem — recorta/redimensiona no client para
 * 3:4 (src/lib/image-crop.ts) antes de enviar, então nunca sobe uma foto
 * fora de proporção. `version`/`onVersionChange` seguem o mesmo
 * versionamento otimista das outras etapas (ADR 0003): o upload também
 * bumpa characters.version, então o form de texto da etapa precisa saber
 * do novo valor antes de salvar de novo.
 */
export function CharacterPortraitUploader({
  characterId,
  version,
  onVersionChange,
  currentUrl,
}: {
  characterId: string;
  version: number;
  onVersionChange: (version: number) => void;
  currentUrl: string | null;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentUrl);
  const [error, setError] = useState<string>();
  const [isPending, setIsPending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (previewUrl?.startsWith("blob:")) return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(undefined);
    setIsPending(true);

    try {
      const cropped = await cropAndResizeToPortrait(file);

      const formData = new FormData();
      formData.set("portrait", cropped, "retrato.jpg");

      const result = await uploadCharacterPortraitAction(characterId, version, formData);
      if (result.error) {
        setError(result.error);
        return;
      }
      setPreviewUrl(URL.createObjectURL(cropped));
      if (result.version) onVersionChange(result.version);
    } catch {
      setError("Não foi possível processar essa imagem. Tente outro arquivo.");
    } finally {
      setIsPending(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const action = previewUrl ? "Trocar foto" : "Escolher foto";
  return (
    <div className="min-w-0">
      <input
        ref={inputRef}
        id="portrait"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={isPending}
        onChange={handleFileChange}
        aria-label="Arquivo do retrato"
        hidden
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={isPending}
        aria-busy={isPending}
        aria-label={action + " do personagem"}
        aria-describedby="portrait-help"
        className="group flex w-full cursor-pointer flex-wrap items-center gap-5 rounded-sm border border-dashed border-ornament-gold/60 bg-surface-wine/30 p-4 text-left transition-colors hover:border-ornament-gold hover:bg-surface-wine focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ornament-gold disabled:cursor-wait"
      >
        <span className="flex aspect-[3/4] w-24 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-border bg-background/60">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewUrl} alt="Retrato do personagem" className="size-full object-cover" />
          ) : <UserRound aria-hidden="true" className="size-10 text-ink-muted" strokeWidth={1.25} />}
        </span>
        <span className="min-w-0 flex-1 basis-44">
          <span className="block font-display text-lg">Retrato do personagem</span>
          <span id="portrait-help" className="mt-1 block text-sm text-ink-muted">
            JPG, PNG ou WebP. Centralize o rosto na imagem para o recorte automático em 3:4.
          </span>
          <span className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-sm border border-ornament-gold bg-surface-wine px-4 py-2 text-sm font-medium text-foreground">
            {isPending ? <LoaderCircle className="size-4 motion-safe:animate-spin" /> :
              previewUrl ? <Camera className="size-4" /> : <ImagePlus className="size-4" />}
            {isPending ? "Enviando…" : action}
          </span>
        </span>
      </button>
      <p role="status" className="text-sm text-ink-muted">
        {isPending ? "Processando o retrato…" : previewUrl?.startsWith("blob:") && !error ? "Foto salva." : ""}
      </p>
      {error && <p role="alert" className="mt-2 text-sm text-accent-crimson-bright">{error}</p>}
    </div>
  );
}
