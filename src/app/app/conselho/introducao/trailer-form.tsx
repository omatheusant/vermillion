"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Premiere } from "../../premiere";

export function TrailerForm({ initial, available }: { initial: string; available: boolean }) {
  const [url, setUrl] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const valid = !url || /^https:\/\/\S+$/.test(url);
  async function publish() {
    setBusy(true);
    setNotice("");
    try {
      const db = createClient();
      let source = url;
      if (file) {
        const bucket = db.storage.from("intro-trailers");
        const key = crypto.randomUUID() + (file.type === "video/mp4" ? ".mp4" : ".webm");
        const upload = await bucket.upload(key, file);
        if (upload.error) {
          setNotice("Falha no envio. Confira o formato e o limite do Supabase ou use um link direto.");
          return;
        }
        source = bucket.getPublicUrl(key).data.publicUrl;
        setFile(null);
        setUrl(source);
      }
      const { error } = await db.rpc("vm_intro", { op: "publish", p: { url: source } });
      if (error) throw error;
      setSaved(source);
      setNotice(source ? "Trailer salvo." : "Introdução salva sem vídeo.");
    } catch {
      setNotice("Não foi possível salvar a introdução. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {preview !== null && <Premiere src={preview} onPreviewEnd={() => {
        if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
        setPreview(null);
      }} />}
      <p className="text-sm text-ink-muted">{!available
        ? "A configuração está indisponível. Você ainda pode testar a prévia."
        : saved ? "Há um trailer configurado." : "Sem vídeo. A tela preta exibirá apenas “Pular introdução →”."}</p>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); void publish(); }}>
        <label>
          Arquivo de vídeo (MP4 ou WebM)
          <input key={file?.name ?? "empty"} type="file" accept="video/mp4,video/webm" disabled={busy}
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              if (chosen && ["video/mp4", "video/webm"].includes(chosen.type)) {
                setFile(chosen);
                setUrl("");
                setNotice("");
              } else if (chosen) setNotice("Escolha um vídeo MP4 ou WebM.");
            }} />
        </label>
        {file && <p className="wrap-anywhere">{file.name}</p>}
        <label>
          Ou link direto para o vídeo
          <input type="url" maxLength={2048} placeholder="https://…" value={url} disabled={busy}
            onChange={(e) => { setFile(null); setUrl(e.target.value.trim()); setNotice(""); }} />
        </label>
        {!valid && <p role="alert">Use um link HTTPS direto para o arquivo.</p>}
        <div className="tools">
          <button type="button" disabled={busy || !valid}
            onClick={() => setPreview(file ? URL.createObjectURL(file) : url)}>Ver prévia</button>
          {(url || file) && <button type="button" disabled={busy}
            onClick={() => { setFile(null); setUrl(""); setNotice(""); }}>Deixar sem vídeo</button>}
          <button type="submit" disabled={!available || busy || !valid || (!file && saved === url)}>
            {busy ? "Salvando…" : "Salvar introdução"}
          </button>
        </div>
        {notice && <p role="status">{notice}</p>}
      </form>
    </>
  );
}
