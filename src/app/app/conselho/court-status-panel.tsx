"use client";

import { useState } from "react";
import { CourtStatus, points, ranks } from "@/components/vermillion/court-status";
import { useChange } from "@/components/vermillion/night-controls";
import { dateText } from "@/lib/night";

export type CourtHistory = {
  score: number;
  events: { at: string; narrator: string; previous: number; score: number; reason: string }[];
};

export function CourtStatusPanel({ pc, data }: { pc: string; data: CourtHistory }) {
  const { pending, save, notice } = useChange();
  const [score, setScore] = useState(data.score);
  const [reason, setReason] = useState("");
  const [saved, setSaved] = useState(false);

  return (
    <section className="panel council-tool silver-frame stack my-6">
      <h2>Status perante a Corte</h2>
      <div className="grid items-center gap-6 lg:grid-cols-2">
        <CourtStatus score={data.score} />
        <form
          className="stack"
          onChange={() => setSaved(false)}
          onSubmit={async (event) => {
            event.preventDefault();
            if (await save("court_status.set", { pc, previous: data.score, score, reason })) {
              setReason("");
              setSaved(true);
            }
          }}
        >
          <label>
            Nova pontuação
            <select value={score} onChange={(e) => setScore(Number(e.target.value))} disabled={pending}>
              {ranks.map(([name], i) => (
                <option key={name} value={i - 5}>{points(i - 5)} · {name}</option>
              ))}
            </select>
          </label>
          <label>
            Justificativa obrigatória
            <textarea required maxLength={2000} rows={3} value={reason}
              onChange={(e) => setReason(e.target.value)} disabled={pending} />
          </label>
          <button type="submit" disabled={pending || score === data.score || !reason.trim()}>
            {pending ? "Salvando…" : "Salvar Status"}
          </button>
          {notice}
          {saved && <p role="status">Status atualizado.</p>}
        </form>
      </div>
      <details>
        <summary className="cursor-pointer">Histórico de alterações ({data.events.length})</summary>
        <ol className="max-h-80 overflow-auto divide-y divide-white/15">
          {data.events.map((event) => (
            <li key={event.at} className="py-3 text-sm">
              <time dateTime={event.at}>{dateText(event.at)}</time> · {event.narrator}
              <strong className="ml-3">{points(event.previous)} → {points(event.score)}</strong>
              <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{event.reason}</p>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
