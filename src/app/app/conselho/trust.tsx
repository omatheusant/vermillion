"use client";
import { useState } from "react";
import { useChange } from "@/components/vermillion/night-controls";
import { dateText, trustLabel, levels, type TrustData } from "@/lib/night";
import { Scale } from "../vinculos/relationships";

export function Trust({ data, pc }: { data: TrustData; pc: string }) {
  const [target, setTarget] = useState("");
  const [done, setDone] = useState("");
  const [score, setScore] = useState("");
  const { save, pending, notice } = useChange();
  const current = data.npcs.find((n) => n.id === target);
  return (
    <section className="stack council-tool panel silver-frame my-6">
      <h2>Vínculos com NPCs</h2>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const remove = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "remove";
          if (remove && !confirm("Remover o vínculo e registrar o motivo no histórico?")) return;
          const reason = String(new FormData(form).get("reason"));
          if (
            await save(remove ? "bonds.remove" : "bonds.rate", {
              pc,
              target,
              reason,
              ...(!remove && { score: Number(score) }),
            })
          ) {
            setDone(remove ? "Vínculo removido." : "Confiança salva.");
            setTarget("");
            setScore("");
            form.reset();
          }
        }}
      >
        <label>
          NPC do Acervo
          <select
            required
            value={target}
            onChange={(e) => {
              setTarget(e.target.value);
              setScore(String(data.npcs.find((n) => n.id === e.target.value)?.score ?? ""));
              setDone("");
            }}
          >
            <option value="">Escolha um NPC</option>
            {data.npcs.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name} · {n.score === null ? "Sem vínculo" : trustLabel(n.score)}
              </option>
            ))}
          </select>
        </label>
        {current && (
          <>
            <label>
              Confiança
              <select value={score} onChange={(e) => setScore(e.target.value)} required>
                <option value="">Selecione a pontuação</option>
                {levels.map((l, i) => (
                  <option key={l} value={i - 5}>
                    {trustLabel(i - 5)}
                  </option>
                ))}
              </select>
            </label>
            {score !== "" && <Scale score={Number(score)} />}
            <label>
              Motivo interno obrigatório
              <textarea key={target} name="reason" required maxLength={2000} />
            </label>
            <div className="tools">
              {current.status === "published" && (
                <button type="submit" disabled={pending}>
                  Salvar confiança
                </button>
              )}
              {current.score !== null && (
                <button type="submit" value="remove" disabled={pending}>
                  Remover vínculo
                </button>
              )}
            </div>
          </>
        )}
        {notice}
        {done && <p role="status">{done}</p>}
      </form>
      <details>
        <summary>Histórico administrativo ({data.history.length})</summary>
        {data.history.map((h) => (
          <article className="ruled" key={h.id}>
            <strong>
              {h.npc_name} · {h.previous ?? "Sem vínculo"} → {h.score ?? "Removido"}
            </strong>
            <p>{h.reason}</p>
            <small>
              {dateText(h.changed_at)} · {h.changed_by}
            </small>
          </article>
        ))}
      </details>
    </section>
  );
}
