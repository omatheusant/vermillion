"use client";

import { uploadVideo } from "./video";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DarkgramAvatar } from "@/components/darkgram/darkgram-avatar";
import { MentionField } from "@/components/darkgram/mention-field";
import { createClient } from "@/lib/supabase/client";
import { createPostAction, setPostLikesAction } from "@/lib/darkgram-actions";
import { PhotoTagPicker } from "@/components/darkgram/photo-tag-picker";
import { LocationPicker, type PickedLocation } from "@/components/darkgram/location-picker";
import {
  DARKGRAM_BUCKET,
  MAX_CAPTION,
  MAX_EXTRA_COUNT,
  MAX_POST_IMAGES,
  type DarkgramProfile,
  type TaggableLocation,
} from "@/lib/darkgram-types";
import { fieldInputClassName } from "@/components/vermillion/form-field";
import { PostDateField, postInstant } from "./post-date";
import { cn } from "@/lib/utils";

type Aspect = "4:5" | "1:1";
const ASPECTS: Record<Aspect, { ratio: number; w: number; h: number; label: string }> = {
  "4:5": { ratio: 4 / 5, w: 1440, h: 1800, label: "Retrato 4:5" },
  "1:1": { ratio: 1, w: 1440, h: 1440, label: "Quadrado 1:1" },
};

interface Item {
  key: string;
  file: File;
  url: string;
  /** Enquadramento no eixo que sobra após o recorte (0 = início, 100 = fim). */
  focus: number;
  naturalRatio: number;
}

/** Recorta no formato escolhido respeitando o enquadramento e reencoda em WebP. */
async function renderItem(item: Item, aspect: Aspect): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(item.file);
  try {
    const target = ASPECTS[aspect];
    const srcRatio = bitmap.width / bitmap.height;
    let cw = bitmap.width;
    let ch = bitmap.height;
    let cx = 0;
    let cy = 0;
    if (srcRatio > target.ratio) {
      cw = Math.round(bitmap.height * target.ratio);
      cx = Math.round((bitmap.width - cw) * (item.focus / 100));
    } else {
      ch = Math.round(bitmap.width / target.ratio);
      cy = Math.round((bitmap.height - ch) * (item.focus / 100));
    }
    const scale = Math.min(1, target.w / cw);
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

export function PostComposer({
  profile,
  following,
  locations,
}: {
  profile: DarkgramProfile;
  following: DarkgramProfile[];
  locations: TaggableLocation[];
}) {
  const router = useRouter();
  const [progress, setProgress] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const captionId = useId();
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState(0);
  const [aspect, setAspect] = useState<Aspect>("4:5");
  const [caption, setCaption] = useState("");
  const [date, setDate] = useState("");
  const [tagged, setTagged] = useState<string[]>([]);
  const [location, setLocation] = useState<PickedLocation>(null);
  // Só a equipe ajusta curtidas manualmente. Para jogadores o banco calcula na publicação.
  const [likes, setLikes] = useState("");
  const likesId = useId();
  const [status, setStatus] = useState<"idle" | "uploading" | "saving">("idle");
  const [error, setError] = useState<string>();

  useEffect(() => () => items.forEach((i) => URL.revokeObjectURL(i.url)), []); // eslint-disable-line react-hooks/exhaustive-deps

  async function addFiles(files: FileList | null) {
    if (!files) return;
    setError(undefined);
    const room = MAX_POST_IMAGES - items.length;
    const accepted = Array.from(files).filter(
      (f) => ["video/mp4", "video/webm"].includes(f.type) || /^image\/(jpeg|png|webp)$/.test(f.type),
    );
    if (accepted.length < files.length) setError("Use JPEG, PNG, WebP, MP4 ou WebM.");
    if (accepted.length > room) setError(`No máximo ${MAX_POST_IMAGES} imagens por post.`);
    const next: Item[] = [];
    for (const file of accepted.slice(0, room)) {
      if (file.type.startsWith("video/")) {
        next.push({ key: crypto.randomUUID(), file, url: URL.createObjectURL(file), focus: 50, naturalRatio: 1 });
        continue;
      }
      if (file.size > 20 * 1024 * 1024) {
        setError("Imagem muito grande (máximo 20MB antes da compressão).");
        continue;
      }
      const url = URL.createObjectURL(file);
      const ratio = await new Promise<number>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img.naturalWidth / img.naturalHeight || 1);
        img.onerror = () => resolve(1);
        img.src = url;
      });
      next.push({
        key: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
        file,
        url,
        focus: 50,
        naturalRatio: ratio,
      });
    }
    setItems((list) => {
      const merged = [...list, ...next];
      setSelected(Math.max(0, merged.length - next.length));
      return merged;
    });
  }

  function remove(key: string) {
    setItems((list) => {
      const item = list.find((i) => i.key === key);
      if (item) URL.revokeObjectURL(item.url);
      const next = list.filter((i) => i.key !== key);
      setSelected((s) => Math.min(s, Math.max(0, next.length - 1)));
      return next;
    });
  }

  function move(index: number, delta: number) {
    setItems((list) => {
      const target = index + delta;
      if (target < 0 || target >= list.length) return list;
      const next = [...list];
      [next[index], next[target]] = [next[target], next[index]];
      setSelected(target);
      return next;
    });
  }

  async function publish() {
    const postDate = postInstant(date);
    if (date && !postDate) return setError("Confira a data e a hora da postagem.");
    if (items.length === 0) return setError("Escolha uma foto ou um vídeo.");
    setError(undefined);
    setProgress(null);
    setStatus("uploading");
    const supabase = createClient();
    const uploaded: { path: string; width: number; height: number }[] = [];
    try {
      for (const item of items) {
        if (item.file.type.startsWith("video/")) {
          setProgress(0);
          uploaded.push(await uploadVideo(item.file, profile.id, false, setProgress));
          continue;
        }
        const { blob, width, height } = await renderItem(item, aspect);
        const ext = blob.type === "image/webp" ? "webp" : "png";
        const path = `${profile.id}/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from(DARKGRAM_BUCKET)
          .upload(path, blob, { contentType: blob.type });
        if (uploadError) throw new Error("Falha ao enviar uma das imagens. Tente de novo.");
        uploaded.push({ path, width, height });
      }
      setStatus("saving");
      const result = await createPostAction({ profileId: profile.id, caption, media: uploaded, tagged, location, postDate });
      if (result.error || !result.id) throw new Error(result.error ?? "Não foi possível publicar.");
      if (profile.kind !== "character" && Number(likes) > 0) await setPostLikesAction(result.id, Number(likes));
      router.push(`/app/darkgram/p/${result.id}`);
      router.refresh();
    } catch (e) {
      if (uploaded.length) await supabase.storage.from(DARKGRAM_BUCKET).remove(uploaded.map((u) => u.path));
      setError(e instanceof Error ? e.message : "Não foi possível publicar.");
      setStatus("idle");
    }
  }

  const current = items[selected];
  const target = ASPECTS[aspect];
  const busy = status !== "idle";
  const axis = current ? (current.naturalRatio > target.ratio ? "x" : "y") : "y";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      {/* Prévia */}
      <section aria-label="Prévia" className="min-w-0">
        {current?.file.type.startsWith("video/") ? (
          <video controls playsInline src={current.url} className="max-h-[65vh] w-full" />
        ) : current ? (
          <div className="mx-auto w-full max-w-[520px]">
            <div
              className="relative overflow-hidden rounded-sm border border-border/70 bg-surface-wine"
              style={{ aspectRatio: `${target.w} / ${target.h}` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={current.url}
                alt="Prévia do recorte"
                className="size-full object-cover"
                style={{ objectPosition: axis === "x" ? `${current.focus}% 50%` : `50% ${current.focus}%` }}
              />
            </div>
            <label className="mt-4 block">
              <span className="flex justify-between font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">
                Enquadramento{" "}
                <span className="normal-case tracking-normal">{axis === "x" ? "esquerda ↔ direita" : "cima ↕ baixo"}</span>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={current.focus}
                onChange={(e) => {
                  const focus = Number(e.target.value);
                  setItems((list) => list.map((i) => (i.key === current.key ? { ...i, focus } : i)));
                }}
                className="mt-2 w-full accent-[var(--ornament-gold)]"
              />
            </label>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mx-auto flex aspect-[4/5] w-full max-w-[520px] flex-col items-center justify-center gap-3 rounded-sm border border-dashed border-border text-ink-muted transition-colors hover:border-ornament-gold/50 hover:text-foreground"
          >
            <ImagePlus className="size-10" aria-hidden="true" />
            <span className="font-display text-2xl text-foreground">Escolha fotos ou vídeos</span>
            <span className="text-sm">Até {MAX_POST_IMAGES}, em carrossel. JPEG, PNG, WebP, MP4 ou WebM.</span>
          </button>
        )}
      </section>

      {/* Detalhes */}
      <aside className="space-y-5">
        <div className="flex items-center gap-3">
          <DarkgramAvatar profile={profile} size="sm" />
          <span className="min-w-0 text-sm">
            <span className="block truncate text-foreground">{profile.displayName}</span>
            <span className="block truncate text-xs text-ink-muted">@{profile.handle}</span>
          </span>
        </div>

        <div>
          <p className="font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">Imagens</p>
          <ul className="mt-2 grid grid-cols-3 gap-2">
            {items.map((item, i) => (
              <li key={item.key} className="relative">
                <button
                  type="button"
                  onClick={() => setSelected(i)}
                  aria-label={`Imagem ${i + 1}`}
                  aria-pressed={i === selected}
                  className={cn(
                    "block w-full overflow-hidden rounded-sm border",
                    i === selected ? "border-ornament-gold" : "border-border/70",
                  )}
                >
                  {item.file.type.startsWith("video/") ? (
                    <video muted preload="metadata" src={item.url} className="aspect-square w-full object-contain" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element -- URL autenticada ou local, sem cache do otimizador
                    <img src={item.url} alt="" className="aspect-square w-full object-cover" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label={`Remover mídia ${i + 1}`}
                  onClick={() => remove(item.key)}
                  className="absolute top-1 right-1 inline-flex size-6 items-center justify-center rounded-full bg-background/85 text-ink-muted hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              </li>
            ))}
            {items.length < MAX_POST_IMAGES ? (
              <li>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  aria-label="Adicionar mídia"
                  className="flex aspect-square w-full items-center justify-center rounded-sm border border-dashed border-border text-ink-muted transition-colors hover:border-ornament-gold/50 hover:text-foreground"
                >
                  <ImagePlus className="size-5" />
                </button>
              </li>
            ) : null}
          </ul>
          {items.length > 1 ? (
            <div className="mt-2 flex gap-2">
              <Button type="button" variant="outline" size="sm" disabled={selected === 0} onClick={() => move(selected, -1)}>
                <ArrowLeft className="size-3.5" /> Antes
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={selected === items.length - 1}
                onClick={() => move(selected, 1)}
              >
                Depois <ArrowRight className="size-3.5" />
              </Button>
            </div>
          ) : null}
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
            multiple
            className="sr-only"
            aria-label="Escolher fotos ou vídeos"
            onChange={(e) => {
              void addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        <div role="radiogroup" aria-label="Formato" className="grid grid-cols-2 gap-2">
          {(Object.keys(ASPECTS) as Aspect[]).map((a) => (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={aspect === a}
              onClick={() => setAspect(a)}
              className={cn(
                "rounded-sm border px-3 py-2 text-sm transition-colors",
                aspect === a
                  ? "border-ornament-gold/60 bg-ornament-gold/10 text-foreground"
                  : "border-border text-ink-muted hover:text-foreground",
              )}
            >
              {ASPECTS[a].label}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor={captionId} className="font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">
            Legenda
          </label>
          <MentionField
            multiline
            id={captionId}
            value={caption}
            onChange={(v) => setCaption(v.slice(0, MAX_CAPTION))}
            rows={5}
            placeholder="O que a noite de hoje mostrou? Use @ para marcar e # para tags."
            className={cn(fieldInputClassName, "mt-1.5 resize-y leading-relaxed")}
          />
          <p className="mt-1 text-right text-xs text-ink-muted tabular">
            {caption.length}/{MAX_CAPTION}
          </p>
        </div>

        <PostDateField value={date} onChange={setDate} optional />
        <LocationPicker locations={locations} value={location} onChange={setLocation} disabled={busy} />

        <PhotoTagPicker following={following} selected={tagged} onChange={setTagged} disabled={busy} />

        {profile.kind !== "character" ? (
          <div>
            <label htmlFor={likesId} className="font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">
              Curtidas exibidas
            </label>
            <input
              id={likesId}
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_EXTRA_COUNT}
              value={likes}
              onChange={(e) => setLikes(e.target.value.replace(/\D/g, "").slice(0, 7))}
              placeholder="0"
              className={cn(fieldInputClassName, "mt-1.5 tabular")}
            />
            <p className="mt-1 text-xs text-ink-muted">Número de cenário para este perfil. Curtidas reais somam por cima.</p>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="text-sm text-accent-crimson-bright">
            {error}
          </p>
        ) : null}

        <Button type="button" className="w-full" size="lg" disabled={busy || items.length === 0} onClick={publish}>
          {status === "uploading"
            ? progress === null
              ? "Enviando…"
              : "Enviando " + progress + "%"
            : status === "saving"
              ? "Publicando…"
              : "Publicar"}
        </Button>
        <p className="text-center text-xs text-ink-muted">Só publicações públicas sem vídeos podem ser enviadas ao Discord.</p>
      </aside>
    </div>
  );
}
