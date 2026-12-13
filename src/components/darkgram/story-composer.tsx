"use client";

import { uploadVideo } from "./video";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ImagePlus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DarkgramAvatar } from "@/components/darkgram/darkgram-avatar";
import { createClient } from "@/lib/supabase/client";
import { createStoryAction } from "@/lib/darkgram-actions";
import { DARKGRAM_BUCKET, MAX_STORY_CAPTION, type DarkgramProfile } from "@/lib/darkgram-types";
import { fieldInputClassName } from "@/components/vermillion/form-field";
import { cn } from "@/lib/utils";

const W = 1080;
const H = 1920;
const RATIO = W / H;

async function renderStory(file: File, focus: number): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  try {
    const src = bitmap.width / bitmap.height;
    let cw = bitmap.width;
    let ch = bitmap.height;
    let cx = 0;
    let cy = 0;
    if (src > RATIO) {
      cw = Math.round(bitmap.height * RATIO);
      cx = Math.round((bitmap.width - cw) * (focus / 100));
    } else {
      ch = Math.round(bitmap.width / RATIO);
      cy = Math.round((bitmap.height - ch) * (focus / 100));
    }
    const scale = Math.min(1, W / cw);
    const width = Math.max(1, Math.round(cw * scale));
    const height = Math.max(1, Math.round(ch * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Este navegador não conseguiu processar a imagem.");
    ctx.drawImage(bitmap, cx, cy, cw, ch, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.86));
    if (!blob) throw new Error("Não foi possível preparar a imagem.");
    return { blob, width, height };
  } finally {
    bitmap.close();
  }
}

/** Story 9:16: some em 24 h (no site e no canal de stories do Discord, se houver). */
export function StoryComposer({ profile }: { profile: DarkgramProfile }) {
  const router = useRouter();
  const [progress, setProgress] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const captionId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [naturalRatio, setNaturalRatio] = useState(RATIO);
  const [focus, setFocus] = useState(50);
  const [caption, setCaption] = useState("");
  const [closeOnly, setCloseOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  function pick(files: FileList | null) {
    const chosen = files?.[0];
    if (!chosen) return;
    if (["video/mp4", "video/webm"].includes(chosen.type)) {
      setFile(chosen);
      setUrl(URL.createObjectURL(chosen));
      setError(undefined);
      return;
    }
    if (!/^image\/(jpeg|png|webp)$/.test(chosen.type)) return setError("Use JPEG, PNG, WebP, MP4 ou WebM.");
    if (chosen.size > 20 * 1024 * 1024) return setError("Imagem muito grande (máximo 20MB).");
    setError(undefined);
    const next = URL.createObjectURL(chosen);
    const img = new Image();
    img.onload = () => setNaturalRatio(img.naturalWidth / img.naturalHeight || RATIO);
    img.src = next;
    setFile(chosen);
    setUrl(next);
    setFocus(50);
  }

  async function publish() {
    if (!file) return;
    setProgress(null);
    setBusy(true);
    setError(undefined);
    const supabase = createClient();
    let path: string | null = null;
    try {
      let width: number, height: number;
      if (file.type.startsWith("video/")) {
        setProgress(0);
        ({ path, width, height } = await uploadVideo(file, profile.id, true, setProgress));
      } else {
        let blob: Blob;
        ({ blob, width, height } = await renderStory(file, focus));
        path = `${profile.id}/story-${crypto.randomUUID()}.${blob.type === "image/webp" ? "webp" : "png"}`;
        const { error: uploadError } = await supabase.storage
          .from(DARKGRAM_BUCKET)
          .upload(path, blob, { contentType: blob.type });
        if (uploadError) throw new Error("Falha ao enviar a imagem. Tente de novo.");
      }
      const result = await createStoryAction({ closeOnly, profileId: profile.id, path, width, height, caption });
      if (result.error) throw new Error(result.error);
      router.push("/app/darkgram");
      router.refresh();
    } catch (e) {
      if (path) await supabase.storage.from(DARKGRAM_BUCKET).remove([path]);
      setError(e instanceof Error ? e.message : "Não foi possível publicar o story.");
      setBusy(false);
    }
  }

  const axis = naturalRatio > RATIO ? "x" : "y";

  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,340px)_1fr] md:items-start">
      <div className="mx-auto w-full max-w-[340px]">
        {file?.type.startsWith("video/") && url ? (
          <video controls playsInline src={url} className="aspect-[9/16] w-full object-contain" />
        ) : url ? (
          <div className="relative aspect-[9/16] overflow-hidden rounded-sm border border-border/70 bg-surface-wine">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt="Prévia do story"
              className="size-full object-cover"
              style={{ objectPosition: axis === "x" ? `${focus}% 50%` : `50% ${focus}%` }}
            />
            <div className="absolute inset-x-3 top-3 flex items-center gap-2">
              <DarkgramAvatar profile={profile} size="xs" />
              <span className="text-sm font-medium text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">{profile.handle}</span>
            </div>
            {caption ? (
              <p className="absolute inset-x-4 bottom-5 text-center text-[0.95rem] leading-snug text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
                {caption}
              </p>
            ) : null}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex aspect-[9/16] w-full flex-col items-center justify-center gap-3 rounded-sm border border-dashed border-border px-6 text-center text-ink-muted transition-colors hover:border-ornament-gold/50 hover:text-foreground"
          >
            <ImagePlus className="size-10" aria-hidden="true" />
            <span className="font-display text-2xl text-foreground">Escolha foto ou vídeo</span>
            <span className="text-sm">Vertical funciona melhor. Some em 24 horas.</span>
          </button>
        )}
      </div>

      <div className="space-y-5">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
          className="sr-only"
          aria-label="Escolher foto ou vídeo do story"
          onChange={(e) => {
            pick(e.target.files);
            e.target.value = "";
          }}
        />
        {url ? (
          <>
            <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
              <RefreshCw className="size-3.5" /> Trocar mídia
            </Button>
            <label hidden={file?.type.startsWith("video/")} className="block">
              <span className="flex justify-between font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">
                Enquadramento{" "}
                <span className="normal-case tracking-normal">{axis === "x" ? "esquerda ↔ direita" : "cima ↕ baixo"}</span>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={focus}
                onChange={(e) => setFocus(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--ornament-gold)]"
              />
            </label>
          </>
        ) : null}

        <div>
          <label htmlFor={captionId} className="font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">
            Legenda
          </label>
          <input
            id={captionId}
            value={caption}
            onChange={(e) => setCaption(e.target.value.slice(0, MAX_STORY_CAPTION))}
            placeholder="Opcional"
            className={cn(fieldInputClassName, "mt-1.5")}
          />
          <p className="mt-1 text-right text-xs text-ink-muted tabular">
            {caption.length}/{MAX_STORY_CAPTION}
          </p>
        </div>

        {error ? (
          <p role="alert" className="text-sm text-accent-crimson-bright">
            {error}
          </p>
        ) : null}

        <div className="dg-audience">
          <button type="button" aria-pressed={!closeOnly} onClick={() => setCloseOnly(false)}>
            Seu story
          </button>
          <button type="button" aria-pressed={closeOnly} onClick={() => setCloseOnly(true)}>
            Close Friends
          </button>
        </div>
        <Button type="button" size="lg" className="w-full" disabled={!file || busy} onClick={publish}>
          {busy ? (progress === null ? "Publicando…" : "Enviando " + progress + "%") : "Publicar story"}
        </Button>
        <p className="text-center text-xs text-ink-muted">
          Fica no ar por 24 horas. Só fotos públicas podem ir para o Discord. Você vê quem assistiu.
        </p>
      </div>
    </div>
  );
}
