"use client";
import { LockKeyhole, Pencil, Search, Users, ContactRound } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { Face, useChange } from "@/components/vermillion/night-controls";
import { relations, levels, trustLabel, type Bonds, type Peer } from "@/lib/night";

export function Scale({ score }: { score: number }) {
  const color = (n: number) => (n === 0 ? "#fff" : n > 0 ? "#70ad82" : "#dd5364");
  return (
    <div className="stack w-full text-center">
      <strong style={{ color: `var(--bond-ink, ${color(score)})` }}>{trustLabel(score)}</strong>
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
      className="stack bond-card"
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
        <Face photo={peer.photo} name={peer.name} />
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
              if (confirm("Excluir este vínculo pessoal?")) void save("bonds.unlink", { pc, target: peer.id });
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
const normalize = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export type NpcOption = Pick<Bonds["npcs"][number], "id" | "name" | "photo"> & {
  role: string | null;
  score: number | null;
};

function NpcLookup({ npcs }: { npcs: NpcOption[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const query = normalize(search);
  const matches = npcs.filter((n) => normalize(n.name).includes(query));
  const selected = npcs.find((n) => n.id === selectedId);
  const score = selected?.score;
  const strength = Math.abs(score ?? 0) / Math.floor(levels.length / 2);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  return (
    <>
      <div className="lookup">
        <Search size={16} aria-hidden />
        <input
          type="search"
          aria-label="Buscar NPC"
          placeholder="Buscar NPC por nome"
          autoComplete="off"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setSelectedId("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && matches.length === 1) {
              setSelectedId(matches[0].id);
              setSearch("");
            }
          }}
        />
      </div>
      <select
        aria-label="Selecionar NPC"
        value={selected?.id ?? ""}
        disabled={!matches.length}
        onChange={(e) => {
          setSelectedId(e.target.value);
          setSearch("");
        }}
      >
        <option value="">{matches.length ? "Escolha um NPC..." : "Nenhum NPC encontrado"}</option>
        {matches.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
      </select>
      <div aria-live="polite" aria-atomic="true">
        {selected ? (
          <article
            key={selected.id}
            className="bond-card bond-npc"
            data-trust={Math.sign(score ?? 0)}
            style={{ "--strength": strength } as CSSProperties}
          >
            <div className="silver-frame bond-portrait">
              <Face photo={selected.photo} name={selected.name} />
            </div>
            <div>
              <h3>{selected.name}</h3>
              {selected.role && <p>{selected.role}</p>}
            </div>
            {score == null ? (
              <strong style={{ color: "var(--bond-ink)" }}>Neutro</strong>
            ) : (
              <Scale score={score} />
            )}
          </article>
        ) : (
          <p className="bond-hint">
            {!npcs.length ? "Nenhum NPC disponível." : !matches.length
              ? "Nenhum NPC encontrado com esse nome."
              : "Selecione um NPC para consultar a confiança registrada pelo Conselho."}
          </p>
        )}
      </div>
    </>
  );
}

export function Relationships({ data, pc }: { data: { npcs: NpcOption[]; players: Peer[] }; pc: string }) {
  const [peer, setPeer] = useState("");
  const linked = data.players.filter((p) => p.kind);
  const target = data.players.find((c) => c.id === peer);
  return (
    <>
      <div className="split">
        <section className="panel silver-frame stack">
          <h2>Vínculos com NPCs</h2>
          <NpcLookup npcs={data.npcs} />
        </section>
        <section className="panel silver-frame stack">
          <h2>Vínculos com jogadores</h2>
          <p className="bond-hint">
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
          {linked
            .filter((p) => p.id !== peer)
            .map((p) => (
              <article key={p.id} className="bond-card">
                <div className="bond-person">
                  <Face photo={p.photo} name={p.name} />
                  <div>
                    <h3>{p.name}</h3>
                    <span className="bond-kind">{p.custom || p.kind}</span>
                  </div>
                  <span className="bond-private">
                    <LockKeyhole size={13} aria-hidden /> Privado
                  </span>
                </div>
                <div className="bond-note">
                  <p className="whitespace-pre-wrap">{p.note}</p>
                  <button aria-label={`Editar vínculo com ${p.name}`} onClick={() => setPeer(p.id)}>
                    <Pencil size={14} aria-hidden /> Editar
                  </button>
                </div>
              </article>
            ))}
        </section>
      </div>
      <section className="bond-summary">
        <h2>Resumo dos vínculos</h2>
        <dl>
          <div>
            <dt>
              <Users aria-hidden /> Vínculos com NPCs
            </dt>
            <dd>{data.npcs.filter((n) => n.score != null).length}</dd>
          </div>
          <div>
            <dt>
              <ContactRound aria-hidden /> Vínculos com jogadores
            </dt>
            <dd>{linked.length}</dd>
          </div>
        </dl>
      </section>
    </>
  );
}
