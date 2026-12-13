"use client";
import { useRef, useEffect, useState } from "react";
import { Play } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { videoBytes, videoSeconds } from "@/lib/darkgram-media";

export async function uploadVideo(file: File, id: string, story: boolean, progress: (pct: number) => void) {
  if (!["video/mp4", "video/webm"].includes(file.type) || file.size > videoBytes)
    throw new Error("Use MP4 ou WebM de até " + videoBytes / 1048576 + " MB.");
  const player = document.createElement("video");
  const url = URL.createObjectURL(file);
  try {
    await new Promise<void>((resolve, reject) => {
      player.onloadedmetadata = () => resolve();
      player.onerror = () => reject(new Error("Vídeo inválido."));
      player.src = url;
    });
    if (!player.videoWidth || !Number.isFinite(player.duration) || player.duration > videoSeconds)
      throw new Error("Use um vídeo de até " + videoSeconds + " segundos.");
    const path = id + "/" + (story ? "story-" : "") + crypto.randomUUID() + "." + file.type.split("/")[1];
    const {
      data: { session },
    } = await createClient().auth.getSession();
    if (!session) throw new Error("Entre novamente.");
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", process.env.NEXT_PUBLIC_SUPABASE_URL + "/storage/v1/object/social/" + path);
      xhr.setRequestHeader("Authorization", "Bearer " + session.access_token);
      xhr.setRequestHeader("apikey", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      xhr.setRequestHeader("Content-Type", file.type);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) progress(Math.round((e.loaded / e.total) * 100));
      };
      const fail = () => reject(new Error("Falha ao enviar o vídeo. Tente novamente."));
      xhr.onerror = fail;
      xhr.onabort = fail;
      xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : fail());
      xhr.send(file);
    });
    return { path, width: player.videoWidth, height: player.videoHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function DarkVideo({ src, preview = false }: { src: string; preview?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setNear(entry.isIntersecting);
        if (!entry.isIntersecting) el.pause();
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    const pause = () => {
      if (document.hidden) el.pause();
    };
    document.addEventListener("visibilitychange", pause);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", pause);
    };
  }, []);
  return (
    <>
      <video
        ref={ref}
        playsInline
        muted
        controls={!preview}
        preload={near ? "metadata" : "none"}
        className="size-full shrink-0 object-contain"
        src={preview ? (near ? src + "#t=0.1" : undefined) : src}
        onPlay={(e) =>
          document.querySelectorAll("video").forEach((v) => {
            if (v !== e.currentTarget) v.pause();
          })
        }
      />
      {preview && <Play aria-label="Vídeo" className="absolute top-2 left-2 size-5 fill-white" />}
    </>
  );
}
