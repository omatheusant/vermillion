"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { fieldInputClassName } from "./form-field";
import { DISCIPLINE_LABELS, SKILL_LABELS } from "@/lib/v5-labels";
import { emptyHunt, eligible, predators, restriction, specKey, huntEffects, type Hunt } from "@/domain/v5/predators";
import { GuideReference, GuideLink } from "./guide-reference";
import { bookReference } from "@/domain/v5/catalog";
import type { Creation } from "@/domain/v5/creation";

export function HuntEditor({ value, onChange, clan, potency }: {
  value: Creation; onChange: (next: Creation) => void; clan: string | null; potency: number;
}) {
  const h = value.hunt;
  const [preview, setPreview] = useState(h.type);
  const current = predators.find(p => p.id === h.type);
  const p = predators.find(item => item.id === preview);
  const blocked = restriction(preview, clan, potency);
  const options = p ? eligible(p, clan) : [];
  const { fields, issues } = huntEffects(h, clan, potency);

  function change(patch: Partial<Hunt>) {
    onChange({ ...value, hunt: { ...h, ...patch } });
  }
  function answer(key: string, text: string) {
    change({ answers: { ...h.answers, [key]: text } });
  }
  function confirm() {
    if (h.type && !window.confirm("Retirar os bônus de " + (current?.name ?? "recém-Abraçado") +
      (h.discipline ? " (−1 em " + DISCIPLINE_LABELS[h.discipline] + ")" : "") +
      "? Revise poderes e especializações. Os textos ficam guardados para uma eventual volta.")) {
      setPreview(h.type);
      return;
    }
    const saved = { ...value.saved };
    if (h.type) saved[h.type] = h;
    onChange({ ...value, saved, hunt: saved[preview] ?? { ...emptyHunt, type: preview } });
  }

  const comparing = preview !== h.type;
  return <section className="mt-6 min-w-0 space-y-4 rounded-sm border border-border p-3 text-sm wrap-anywhere sm:p-4 [&_label]:min-w-0 [&_select]:max-w-full">
    <div>
      <h2 className="font-display text-xl">2. Tipo de predador</h2>
      <p className="mt-1 text-ink-muted">Como você costuma se alimentar? Compare os métodos e confirme um para receber uma especialização e um ponto de Disciplina.</p>
    </div>
    <GuideLink page={13} title="Comparar os tipos de predador no Acervo" />
    <label className="block">{h.type ? "Comparar com outro método" : "Método de caça"}
      <select className={fieldInputClassName} value={preview} onChange={e => setPreview(e.target.value)}>
        <option value="" disabled>Escolha para ver os efeitos</option>
        {predators.map(item => <option key={item.id} value={item.id}>{item.name} · {item.habit}</option>)}
        <option value="newborn">Recém-Abraçado sem método</option>
      </select>
    </label>
    {preview && <div className="space-y-2 border-l-2 border-ornament-gold/60 pl-3">
      <p role="status" className="font-medium">{comparing ? "Prévia" : "Escolha atual"} · {p?.name ?? "Recém-Abraçado"}</p>
      {p ? <>
        <GuideReference id={p.id} />
        <p>Disciplina (+1) · {options.map(d => DISCIPLINE_LABELS[d]).join(" ou ")}</p>
        {options.length < p.disciplines.length && <p>Feitiçaria de Sangue exige Tremere ou Banu Haqim.</p>}
        {comparing && <p>Especialização · {p.specs.map(([id,label]) => SKILL_LABELS[id] + " (" + label.replace("@","") + ")").join(" ou ")}</p>}
        <p className="text-ink-muted">{p.summary}</p>
        <p className="text-xs text-ink-muted">{bookReference(p.source)}</p>
        {blocked && <p role="alert" className="text-accent-crimson-bright">{blocked}</p>}
      </> : <p>Use apenas com autorização da narração. Você não recebe bônus de caça.</p>}
    </div>}
    {comparing && preview && <>
      {h.type && <p>Até confirmar a troca, vale a escolha atual de {current?.name ?? "Recém-Abraçado"}.</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="button" disabled={!!blocked} onClick={confirm}>{h.type ? "Confirmar troca" : "Confirmar escolha"}</Button>
        <Button type="button" variant="outline" onClick={() => setPreview(h.type)}>Cancelar</Button>
      </div>
    </>}
    {p && !comparing && <>
      <h3 className="border-t border-border pt-4 font-medium">Complete as escolhas de {p.name}</h3>
      <div className="grid gap-3 lg:grid-cols-2">
        <label>Disciplina que recebe +1
          <select className={fieldInputClassName} value={h.discipline} onChange={e => {
              if (h.discipline && value.powers.some(id => id.startsWith(h.discipline+"-")) &&
                !window.confirm("O bônus sairá de " + DISCIPLINE_LABELS[h.discipline] + ". Revise os poderes afetados. Confirmar?")) return;
              change({ discipline:e.target.value });
            }}>
            <option value="">Escolha uma</option>
            {options.map(d => <option key={d} value={d}>{DISCIPLINE_LABELS[d]}</option>)}
          </select>
        </label>
        <label>Especialização gratuita
          <select className={fieldInputClassName} value={h.specialty} onChange={e => change({ specialty:e.target.value })}>
            <option value="">Escolha uma</option>
            {p.specs.map((s,i) => <option key={specKey(s,i)} value={specKey(s,i)}>{SKILL_LABELS[s[0]]} · {s[1].replace("@","")}</option>)}
          </select>
        </label>
        {p.choices?.map(([key,names,n,flaw]) => <label key={key}>{flaw ? "Defeito" : "Antecedente"} · {n}
          <select className={fieldInputClassName} value={h.answers[key] ?? ""} onChange={e => answer(key,e.target.value)}>
            <option value="">Escolha um</option>
            {names.map((name,i) => <option key={name} value={i}>{name}</option>)}
          </select>
        </label>)}
      </div>
      {p.splits?.map(([key,left,right,total]) => {
        const rest = total - Number(h.answers[key] || 0) - Number(h.answers[key+"Other"] || 0);
        return <fieldset key={key} className="grid min-w-0 grid-cols-2 gap-3">
          <legend aria-live="polite">{rest < 0 ? "Excesso de " + -rest : "Restam " + rest} de {total} pontos</legend>
          {[left,right].map((name,i) => {
            const id = i ? key + "Other" : key;
            return <label key={id}>{name}
              <select className={fieldInputClassName} value={h.answers[id] || "0"} onChange={e => answer(id,e.target.value)}>
                {Array.from({length:total+1},(_,n) => <option key={n}>{n}</option>)}
              </select>
            </label>;
          })}
        </fieldset>;
      })}
      {Object.entries(fields).map(([key,title]) => <label key={key} className="block">{title} · privado
        <textarea rows={2} className={fieldInputClassName} maxLength={4000} value={h.answers[key] ?? ""} onChange={e => answer(key,e.target.value)} />
      </label>)}
      <p aria-live="polite" className="text-ink-muted">{issues[0] ?? "Escolhas completas. Confira seus poderes abaixo."}</p>
    </>}
  </section>;
}
