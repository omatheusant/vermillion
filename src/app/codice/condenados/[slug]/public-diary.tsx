"use client";

import { useRef, useState, useLayoutEffect } from "react";
import { BookOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { read } from "@/app/app/anotacoes/ink";
import { Preview } from "@/app/app/anotacoes/legacy";

type Entry = { title: string; created: string; body: string };

function EntryBody({ body }: { body: string }) {
  const output = useRef<HTMLDivElement>(null);
  const legacy = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    read(output.current!, body, legacy.current!);
  }, [body]);
  return (
    <>
      <div hidden ref={legacy}>
        <Preview body={body} />
      </div>
      <div
        ref={output}
        className="whitespace-pre-wrap [overflow-wrap:anywhere] [&_img]:max-w-full [&_ul]:list-inside [&_ul]:list-disc [&_ol]:list-inside [&_ol]:list-decimal"
      />
    </>
  );
}

export function PublicDiary({ pc }: { pc: string }) {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  async function toggle() {
    if (entries) return setEntries(null);
    setLoading(true);
    setError(false);
    try {
      const { data } = await createClient().rpc("vm_journal_visibility", { op: "read", p: { pc } });
      if (!Array.isArray(data)) throw new Error();
      setEntries(data as Entry[]);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }
  return (
    <section className="my-4">
      <button
        onClick={toggle}
        disabled={loading}
        aria-expanded={!!entries}
        className="flex items-center gap-2 rounded border border-red-800 bg-red-950/50 px-4 py-2"
      >
        <BookOpen size={18} /> {loading ? "Abrindo…" : entries ? "Fechar diário" : "Ler diário público"}
      </button>
      {error && <p role="alert">Diário indisponível.</p>}
      {entries?.length === 0 && <p>Diário sem anotações.</p>}
      {entries?.map(({ title, created, body }, index) => (
        <details key={created + index} className="mt-3 rounded border border-red-950 bg-black/70 p-4">
          <summary className="cursor-pointer break-words">
            {title || "Sem título"} · {new Date(created).toLocaleDateString("pt-BR")}
          </summary>
          <EntryBody body={body} />
        </details>
      ))}
    </section>
  );
}
