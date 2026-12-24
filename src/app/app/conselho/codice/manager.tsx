"use client";

/* eslint-disable @next/next/no-img-element -- arquivos locais e versões privadas sem cache */
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { asset, categories, key, type Category, type Entry, type Revision } from "@/lib/codex-images";
import { changeImage } from "./actions";

const date = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
function stamp(row: Revision) {
  return date.format(new Date(row.changed_at)) + " · @" + row.username;
}

function Photo({ entry, src }: { entry: Entry; src: string | null }) {
  return <div className="codex-sample" style={{ aspectRatio: entry.ratio }}>
    {src ? <img loading="lazy" src={src} alt={entry.name} style={{ objectFit: entry.fit, objectPosition: entry.slot === "banner" ? "50% 46%" : "center" }} /> : "Sem imagem"}
  </div>;
}

function versionsBySlot(revisions: Revision[]) {
  const groups = new Map<string, Revision[]>();
  for (const row of revisions) {
    const id = key(row.record_id, row.slot);
    const rows = groups.get(id) ?? [];
    rows.push(row);
    groups.set(id, rows);
  }
  return groups;
}

type Mode = "Alterar imagem" | "Visualizar imagem" | "Histórico" | "Restaurar original";
type Selection = { entry: Entry; mode: Mode; current: string | null; rows: Revision[] };
export function ImageManager({ category, entries, revisions }: { category: Category; entries: Entry[]; revisions: Revision[] }) {
  const [search, setSearch] = useState("");
  const [selection, select] = useState<Selection | null>(null);
  const [notice, setNotice] = useState("");
  const groups = versionsBySlot(revisions);
  const [slots, setSlots] = useState<Record<string,string>>({});
  const byNpc = new Map<string, Entry[]>();
  if (category === "npcs") {
    for (const entry of entries) {
      const list = byNpc.get(entry.id) ?? [];
      list.push(entry);
      byNpc.set(entry.id, list);
    }
  }
  const matches = entries.filter(entry => (entry.name + " " + entry.label).toLowerCase().includes(search.trim().toLowerCase()));
  const shown: Entry[] = [];
  const seen = new Set<string>();
  for (const entry of matches) {
    if (category === "npcs" && seen.has(entry.id)) continue;
    seen.add(entry.id);
    shown.push(byNpc.get(entry.id)?.find(option => option.slot === slots[entry.id]) ?? entry);
  }
  return <>
    {category === "npcs" && <p>Escolha a imagem de cada NPC. Para editar o perfil e o menu do Discord, abra o <a className="underline" href="https://vermillion-acervo-teste.sabledesu.workers.dev/npcs">Acervo de NPCs</a>.</p>}
    <Input type="search" placeholder="Pesquisar por nome ou imagem…" aria-label="Pesquisar imagem" value={search} onChange={e => { setSearch(e.target.value); setSlots({}); }} />
    <div role="status">{notice}</div>
    {!shown.length && <p>Nenhum registro encontrado.</p>}
    {shown.map(entry => {
      const id = key(entry.id, entry.slot);
      const rows = groups.get(id) ?? [];
      const latest = rows[0];
      const current = latest?.image ? asset(latest.image) : entry.src;
      function open(mode: Mode) { setNotice(""); select({ entry, mode, current, rows }); }
      return <article key={id} className="codex-row">
        <Photo entry={entry} src={current} />
        <div className="min-w-0">
          <h2>{entry.name}</h2>
          {category === "npcs" ? (
            <select className="my-2 block w-full max-w-xs rounded-sm border border-border bg-background p-2 text-sm"
              aria-label={"Imagem de " + entry.name} value={entry.slot}
              onChange={e => setSlots({ ...slots, [entry.id]: e.target.value })}>
              {byNpc.get(entry.id)?.map(option => <option key={option.slot} value={option.slot}>
                {option.label}{!option.src && !groups.get(key(option.id, option.slot))?.[0]?.image ? " (sem imagem)" : ""}
              </option>)}
            </select>
          ) : <div>{entry.label}</div>}
          <small>{latest ? stamp(latest) : "Original · sem alterações"}</small>
          <div className="codex-actions">
            <Button size="sm" onClick={() => open("Alterar imagem")}>Alterar imagem</Button>
            <Button size="sm" variant="outline" disabled={!current} onClick={() => open("Visualizar imagem")}>Visualizar imagem</Button>
            <Button size="sm" variant="outline" disabled={!latest || latest.original === latest.image} onClick={() => open("Restaurar original")}>Restaurar original</Button>
            <Button size="sm" variant="ghost" disabled={!latest} onClick={() => open("Histórico")}>Histórico ({rows.length})</Button>
          </div>
        </div>
      </article>;
    })}
    {selection && <Editor {...selection} category={category} close={saved => {
      select(null);
      if (saved) setNotice("Imagem atualizada no Códice.");
    }} />}
  </>;
}

const controls = { zoom: "Zoom", x: "Horizontal", y: "Vertical" };
const centered = { zoom: 1, x: 50, y: 50 };

function Editor({ entry, mode, current, rows, category, close }: Selection & { category: Category; close: (saved: boolean) => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [photo, setPhoto] = useState<HTMLImageElement>();
  const [frame, setFrame] = useState(centered);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [restore, setRestore] = useState<number | undefined>(mode === "Restaurar original" ? 0 : undefined);
  const latest = rows[0];
  const target = restore === 0 ? latest?.original : rows.find(row => row.revision === restore)?.image;
  const upload = useRef(0);
  useEffect(() => { modal.current?.showModal(); }, []);
  useEffect(() => {
    const el = canvas.current;
    if (!photo || !el) return;
    const width = photo.naturalWidth, height = photo.naturalHeight;
    const base = entry.fit === "contain" ? Math.max(width / entry.ratio, height) : Math.min(width / entry.ratio, height);
    const scale = Math.min(1, 2200 / Math.max(base, base * entry.ratio));
    el.height = Math.max(1, Math.round(base * scale));
    el.width = Math.max(1, Math.round(base * entry.ratio * scale));
    const w = width * scale * frame.zoom, h = height * scale * frame.zoom;
    el.getContext("2d")?.drawImage(photo, (el.width - w) * frame.x / 100, (el.height - h) * frame.y / 100, w, h);
  }, [photo, frame, entry]);

  async function load(file?: File) {
    const token = ++upload.current;
    setPhoto(undefined);
    setError("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 20_000_000) {
      setError("Use PNG, JPG, JPEG ou WEBP de até 20 MB."); return;
    }
    const image = new Image();
    image.src = URL.createObjectURL(file);
    try {
      await image.decode();
      if (image.naturalHeight * image.naturalWidth > 40000000) throw Error();
      if (token === upload.current) { setFrame(entry.slot === "banner" ? { ...centered, y: 46 } : centered); setPhoto(image); }
    } catch {
      if (token === upload.current) setError("Imagem inválida ou maior que 40 megapixels.");
    } finally { URL.revokeObjectURL(image.src); }
  }

  async function save() {
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("category", category);
      form.set("id", entry.id);
      form.set("slot", entry.slot);
      form.set("revision", String(latest?.revision ?? 0));
      if (restore !== undefined) form.set("version", String(restore));
      else {
        const el = canvas.current;
        if (!el || !photo) throw Error();
        const blob = await new Promise<Blob | null>(resolve => el.toBlob(resolve, "image/webp", .96));
        if (!blob || blob.size > 4000000) { setError("Reduza a resolução da imagem e tente novamente."); return; }
        form.set("file", blob, "codice.webp");
      }
      const message = await changeImage(form);
      if (message) setError(message);
      else close(true);
    } catch { setError("Não foi possível salvar. Confira sua conexão e tente novamente."); }
    finally { setBusy(false); }
  }

  const editing = mode === "Alterar imagem";
  return <dialog ref={modal} className="codex-dialog panel silver-frame" aria-labelledby="image-heading"
    onCancel={event => { event.preventDefault(); if (!busy) close(false); }}>
    <h2 id="image-heading">{mode}</h2>
    <p>{categories[category]} · {entry.name} · {entry.label}</p>
    {mode === "Visualizar imagem" && current && <img className="max-h-[65dvh] mx-auto" src={current} alt={entry.name} />}
    {editing && <Input type="file" disabled={busy} aria-label="Nova imagem" accept=".png,.jpg,.jpeg,.webp" onChange={e => load(e.target.files?.[0])} />}
    {(editing || restore !== undefined) && <>
      <div className="codex-compare" data-category={category}>
        <div>Atual<Photo entry={entry} src={current} /></div>
        <div>{restore === 0 ? "Original" : "Nova imagem"}
          {editing ? <canvas ref={canvas} className="codex-sample" style={{ aspectRatio: entry.ratio }} />
            : <Photo entry={entry} src={target ?? null} />}
        </div>
      </div>
      {editing && photo && (Object.keys(controls) as (keyof typeof frame)[]).map(k =>
        <label key={k}>{controls[k]}
          <input type="range" disabled={busy} min={k === "zoom" ? 0.5 : 0} max={k === "zoom" ? 4 : 100} step={k === "zoom" ? 0.01 : 1}
            value={frame[k]} onChange={e => setFrame({ ...frame, [k]: Number(e.target.value) })} />
        </label>)}
    </>}
    {mode === "Histórico" && restore === undefined && rows.map((row, index) =>
      <article key={row.revision} className="py-4 border-t border-white/20">
        <p>{row.label} · {row.restored ? "Restauração" : "Substituição"}</p>
        <small>{stamp(row)}</small>
        <div className="codex-compare">
          <div>Anterior<Photo entry={entry} src={row.previous ? asset(row.previous) : null} /></div>
          <div>Publicada<Photo entry={entry} src={row.image ? asset(row.image) : null} /></div>
        </div>
        <div className="codex-actions">
          <Button variant="outline" disabled={row.previous === latest.image} onClick={() => setRestore(rows[index + 1]?.revision ?? 0)}>Restaurar anterior</Button>
          <Button variant="outline" disabled={row.image === latest.image} onClick={() => setRestore(row.revision)}>Restaurar esta versão</Button>
        </div>
      </article>)}
    {error && <p role="alert">{error}</p>}
    <div className="codex-actions">
      {(editing || restore !== undefined) && <Button disabled={busy || (editing && !photo)} onClick={save}>
        {busy ? "Salvando…" : editing ? "Salvar alterações" : "Confirmar restauração"}
      </Button>}
      <Button variant="outline" disabled={busy} onClick={() => close(false)}>{editing || restore !== undefined ? "Cancelar" : "Fechar"}</Button>
    </div>
  </dialog>;
}
