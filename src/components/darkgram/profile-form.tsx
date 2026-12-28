"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";
import { DarkgramAvatar } from "@/components/darkgram/darkgram-avatar";
import { ProfileMusic } from "@/components/darkgram/profile-music";
import { invalidTrack, spotifyTrackId, spotifyTrackUrl } from "@/lib/darkgram-spotify";
import { createClient } from "@/lib/supabase/client";
import { createProfileAction, updateProfileAction } from "@/lib/darkgram-actions";
import { DARKGRAM_BUCKET, MAX_BIO, MAX_SUBTITLE, suggestHandle, type DarkgramProfile } from "@/lib/darkgram-types";
import { cn } from "@/lib/utils";

/** Recorte quadrado 512px em WebP para o avatar. */
async function squareAvatar(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(512, side);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Este navegador não conseguiu processar a imagem.");
    // Retratos costumam ter o rosto no terço de cima: corta mais embaixo.
    const sy = bitmap.height > bitmap.width ? Math.round((bitmap.height - side) * 0.2) : 0;
    const sx = Math.round((bitmap.width - side) / 2);
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.88));
    if (!blob) throw new Error("Não foi possível preparar a imagem.");
    return blob;
  } finally {
    bitmap.close();
  }
}

type Mode =
  | { kind: "create"; characterId?: string; npcId?: string; locationId?: string; other?: boolean; defaultName: string }
  | { kind: "edit"; profile: DarkgramProfile; trackId: string | null };

export function ProfileForm({ mode, submitLabel }: { mode: Mode; submitLabel?: string }) {
  const router = useRouter();
  const id = useId();
  const editing = mode.kind === "edit" ? mode.profile : null;
  const [handle, setHandle] = useState(editing?.handle ?? suggestHandle(mode.kind === "create" ? mode.defaultName : ""));
  const [displayName, setDisplayName] = useState(editing?.displayName ?? (mode.kind === "create" ? mode.defaultName : ""));
  const [subtitle, setSubtitle] = useState(editing?.customSubtitle ?? "");
  const [bio, setBio] = useState(editing?.bio ?? "");
  const [music, setMusic] = useState(mode.kind === "edit" && mode.trackId ? spotifyTrackUrl(mode.trackId) : "");
  const trackId = spotifyTrackId(music);
  const musicError = music.trim() && !trackId ? invalidTrack : undefined;
  const musicRef = useRef<HTMLInputElement>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(editing?.avatarUrl ?? null);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (musicError) return musicRef.current?.focus();
    setError(undefined);
    startTransition(async () => {
      if (mode.kind === "create") {
        const result = await createProfileAction({ characterId: mode.characterId, npcId: mode.npcId, locationId: mode.locationId, other: mode.other, handle, displayName, subtitle, bio, spotifyTrackId: trackId });
        if (result.error || !result.id) return setError(result.error ?? "Não foi possível criar o perfil.");
        if (avatarFile) await uploadAvatar(result.id, result.handle ?? handle);
        router.push(`/app/darkgram/u/${result.handle ?? handle}`);
        router.refresh();
        return;
      }
      let avatarPath: string | undefined;
      if (avatarFile) {
        const uploaded = await uploadAvatar(mode.profile.id, null);
        if (!uploaded) return;
        avatarPath = uploaded;
      }
      const result = await updateProfileAction(mode.profile.id, { handle, displayName, subtitle, bio, avatarPath, spotifyTrackId: trackId });
      if (result.error) return setError(result.error);
      router.push(`/app/darkgram/u/${result.handle ?? handle}`);
      router.refresh();
    });
  }

  /** Sobe o avatar direto para o Storage. Na criação, já grava no perfil. */
  async function uploadAvatar(profileId: string, createdHandle: string | null): Promise<string | null> {
    try {
      const blob = await squareAvatar(avatarFile!);
      const path = `${profileId}/avatar-${Date.now().toString(36)}.webp`;
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage.from(DARKGRAM_BUCKET).upload(path, blob, { contentType: "image/webp" });
      if (uploadError) throw uploadError;
      if (createdHandle) await updateProfileAction(profileId, { handle: createdHandle, displayName, subtitle, bio, avatarPath: path });
      return path;
    } catch {
      setError("O perfil foi salvo, mas o avatar não subiu. Tente trocar de novo.");
      return null;
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <div className="flex items-center gap-5">
        <DarkgramAvatar profile={{ displayName: displayName || "?", avatarUrl: avatarPreview, memorial: false }} size="lg" />
        <div>
          <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
            <ImagePlus className="size-3.5" /> {avatarPreview ? "Trocar avatar" : "Enviar avatar"}
          </Button>
          <p className="mt-1.5 text-xs text-ink-muted">
            {mode.kind === "create" && mode.characterId ? "Sem avatar, o retrato do personagem é usado." : "Recorte quadrado automático."}
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            aria-label="Escolher avatar"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setAvatarFile(file);
              setAvatarPreview(URL.createObjectURL(file));
              e.target.value = "";
            }}
          />
        </div>
      </div>

      <FormField label="Nome exibido" htmlFor={`${id}-name`}>
        <input id={`${id}-name`} value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={60} className={fieldInputClassName} />
      </FormField>

      <FormField label="@ no Darkgram" htmlFor={`${id}-handle`}>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-ink-muted">@</span>
          <input
            id={`${id}-handle`}
            value={handle}
            onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, "").slice(0, 30))}
            className={cn(fieldInputClassName, "pl-7")}
            aria-describedby={`${id}-handle-hint`}
          />
        </div>
        <p id={`${id}-handle-hint`} className="text-xs text-ink-muted">
          3 a 30 caracteres: letras minúsculas, números, ponto ou _.
        </p>
      </FormField>

      <FormField label="Subtítulo (opcional)" htmlFor={`${id}-subtitle`}>
        <input
          id={`${id}-subtitle`}
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          placeholder="Músico/banda"
          maxLength={MAX_SUBTITLE}
          className={fieldInputClassName}
        />
        <p className="text-xs text-ink-muted">Aparece abaixo do nome. Se ficar vazio, o personagem exibe o clã.</p>
      </FormField>

      <FormField label="Bio" htmlFor={`${id}-bio`}>
        <textarea
          id={`${id}-bio`}
          value={bio}
          onChange={(e) => setBio(e.target.value.slice(0, MAX_BIO))}
          rows={3}
          placeholder="Uma linha sobre quem o mundo acha que você é."
          className={cn(fieldInputClassName, "resize-y")}
        />
        <p className="text-right text-xs text-ink-muted tabular">
          {bio.length}/{MAX_BIO}
        </p>
      </FormField>

      <FormField label="Música do perfil (opcional)" htmlFor={`${id}-music`} error={musicError}>
        <input
          ref={musicRef}
          id={`${id}-music`}
          inputMode="url"
          autoCapitalize="none"
          spellCheck={false}
          className={fieldInputClassName}
          placeholder="https://open.spotify.com/track/…"
          value={music}
          maxLength={2048}
          onChange={(event) => setMusic(event.target.value)}
          aria-invalid={!!musicError}
          aria-describedby={`${id}-music-${musicError ? "error" : "hint"}`}
        />
        <p id={`${id}-music-hint`} className="text-xs text-ink-muted">
          No Spotify, abra a faixa e escolha Compartilhar → Copiar link da música.
        </p>
        {trackId ? <ProfileMusic key={trackId} trackId={trackId} preview /> : null}
        {music ? (
          <button type="button" className="py-1 text-xs text-foreground underline underline-offset-4"
            onClick={() => { setMusic(""); musicRef.current?.focus(); }}>
            Remover música
          </button>
        ) : null}
      </FormField>

      {error ? (
        <p role="alert" className="text-sm text-accent-crimson-bright">
          {error}
        </p>
      ) : null}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Salvando…" : (submitLabel ?? (mode.kind === "create" ? "Criar perfil" : "Salvar perfil"))}
      </Button>
    </form>
  );
}
