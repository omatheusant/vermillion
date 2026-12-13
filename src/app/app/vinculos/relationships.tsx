"use client";
import { useState } from "react";
import { Face, useChange } from "@/components/vermillion/night-controls";
import { relations, levels, trustLabel, type Bonds, type Peer } from "@/lib/night";

export function Scale({ score }: { score: number }) {
  const color = (n: number) => (n === 0 ? "#fff" : n > 0 ? "#70ad82" : "#dd5364");
  return (
    <div className="stack text-center">
      <strong style={{ color: color(score) }}>{trustLabel(score)}</strong>
      <div aria-hidden className="grid grid-cols-11 gap-1">
        {levels.map((label, i) => (
          <span key={label} style={{ color: color(i - 5) }} className="text-xs">
            <span
              className={
                "block h-1.5 rounded-full bg-current mb-2 " +
                (i === score + 5 ? "outline outline-offset-2" : "opacity-50")
              }
            />
            {i > 5 ? "+" : ""}
            {i - 5}
          </span>
        ))}
      </div>
    </div>
  );
}
function PeerForm({ peer, pc }: { peer: Peer; pc: string }) {
  const [kind, setKind] = useState(peer.kind ?? "");
  const { save, pending, notice } = useChange();
  const [done, setDone] = useState(false);
  return (
    <form
      className="stack"
      onChange={() => setDone(false)}
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        if (
          await save("bonds.link", {
            pc,
            target: peer.id,
            kind,
            custom: String(f.get("custom") ?? ""),
            note: String(f.get("note") ?? ""),
          })
        )
          setDone(true);
      }}
    >
      <div className="tools">
        <Face photo={peer.photo} />
        {peer.name}
      </div>
      <label>
        Relacionamento
        <select value={kind} onChange={(e) => setKind(e.target.value)} required>
          <option value="">Escolha uma relação</option>
          {relations.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      {kind === "Relação personalizada" && (
        <label>
          Nome da relação
          <input name="custom" defaultValue={peer.custom ?? ""} maxLength={90} required />
        </label>
      )}
      <label>
        Observação pessoal
        <textarea name="note" maxLength={3000} defaultValue={peer.note ?? ""} />
      </label>
      <div className="tools">
        <button type="submit" disabled={pending}>
          Salvar vínculo
        </button>
        {peer.kind && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (confirm("Excluir este vínculo pessoal?"))
                void save("bonds.unlink", { pc, target: peer.id });
            }}
          >
            Excluir
          </button>
        )}
      </div>
      {notice}
      {done && <p role="status">Vínculo salvo.</p>}
    </form>
  );
}
export function Relationships({ data, pc }: { data: Bonds; pc: string }) {
  const [search, setSearch] = useState(""),
    [npc, setNpc] = useState(""),
    [peer, setPeer] = useState("");
  const list = data.npcs.filter((n) => n.name.toLowerCase().includes(search.toLowerCase()));
  const selected = list.find((n) => n.id === npc) ?? list[0];
  const target = data.players.find((c) => c.id === peer);
  return (
    <div className="split">
      <section className="panel silver-frame stack">
        <h2>Vínculos com NPCs</h2>
        {!data.npcs.length ? (
          <p className="muted">Nenhum vínculo registrado pelo Conselho.</p>
        ) : (
          <>
            <input
              aria-label="Pesquisar NPC"
              placeholder="Pesquisar NPC"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {selected ? (
              <>
                <select aria-label="NPC" value={selected.id} onChange={(e) => setNpc(e.target.value)}>
                  {list.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name}
                    </option>
                  ))}
                </select>
                {selected.photo && (
                  <div className="mx-auto w-44 [&_.face]:w-full [&_.face]:h-auto [&_.face]:aspect-[4/5] [&_.face]:rounded-lg">
                    <Face photo={selected.photo} />
                  </div>
                )}
                <h3 className="text-center text-xl">{selected.name}</h3>
                <Scale score={selected.score} />
              </>
            ) : (
              <p>Nenhum resultado.</p>
            )}
          </>
        )}
      </section>
      <section className="panel silver-frame stack">
        <h2>Vínculos com jogadores</h2>
        <p className="muted">
          Somente você vê estas relações. O outro personagem não recebe um vínculo automático.
        </p>
        <select aria-label="Personagem jogador" value={peer} onChange={(e) => setPeer(e.target.value)}>
          <option value="">Escolha um personagem</option>
          {data.players.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        {target && <PeerForm peer={target} pc={pc} key={target.id + String(target.kind)} />}
        {data.players
          .filter((p) => p.kind)
          .map((p) => (
            <div key={p.id} className="ruled stack">
              <div className="tools">
                <Face photo={p.photo} />
                <button onClick={() => setPeer(p.id)}>{p.name} · Editar</button>
              </div>
              <strong>{p.custom || p.kind}</strong>
              <p className="whitespace-pre-wrap">{p.note}</p>
            </div>
          ))}
      </section>
    </div>
  );
}
