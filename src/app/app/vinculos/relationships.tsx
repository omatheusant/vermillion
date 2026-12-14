"use client";
import { LockKeyhole, Pencil, Search, Users, ContactRound } from "lucide-react";
import { useId, useState } from "react";
import { Face, useChange } from "@/components/vermillion/night-controls";
import { relations, levels, trustLabel, type Bonds, type Peer } from "@/lib/night";

export function Scale({ score }: { score: number }) {
  const color = (n: number) => (n === 0 ? "#fff" : n > 0 ? "#70ad82" : "#dd5364");
  return (
    <div className="stack w-full text-center">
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

type Roles = { roles: Record<string, string | null> };

function NpcLookup({ npcs, roles }: Pick<Bonds, "npcs"> & Roles) {
  const id = useId();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const query = normalize(search);
  const matches = query ? npcs.filter((n) => normalize(n.name).includes(query)) : [];
  const selected = npcs.find((n) => n.id === selectedId);
  const visible = selected ? [selected] : query ? matches : npcs;
  function choose(n: Bonds["npcs"][number]) {
    setSearch(n.name);
    setSelectedId(n.id);
    setOpen(false);
    setActive(-1);
  }
  return (
    <>
      <div className="lookup">
        <Search size={16} aria-hidden />
        <input
          type="search"
          role="combobox"
          aria-label="Buscar NPC"
          placeholder="Buscar NPC"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={open && matches.length > 0}
          aria-controls={id}
          aria-activedescendant={open && matches[active] ? id + "-" + active : undefined}
          value={search}
          onFocus={(e) => {
            e.target.select();
            setOpen(!selectedId);
          }}
          onBlur={() => setOpen(false)}
          onChange={(e) => {
            setSearch(e.target.value);
            setSelectedId("");
            setActive(-1);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape" && open) {
              e.preventDefault();
              setOpen(false);
              return;
            }
            if (!matches.length) return;
            if (e.key === "Enter" && open && matches[active]) {
              e.preventDefault();
              choose(matches[active]);
            }
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              const next =
                e.key === "ArrowDown"
                  ? (active + 1) % matches.length
                  : active <= 0
                    ? matches.length - 1
                    : active - 1;
              setActive(next);
              setOpen(true);
              requestAnimationFrame(() =>
                document.getElementById(id + "-" + next)?.scrollIntoView({ block: "nearest" }),
              );
            }
          }}
        />
        <ul id={id} role="listbox" aria-label="NPCs encontrados" hidden={!open || !query || !matches.length}>
          {matches.map((n, i) => (
            <li
              role="option"
              id={id + "-" + i}
              key={n.id}
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(n)}
            >
              {n.name}
            </li>
          ))}
        </ul>
        {open && query && !matches.length && (
          <p className="muted mt-3" role="status">
            Nenhum vínculo encontrado com esse nome.
          </p>
        )}
      </div>
      <p className="bond-hint">
        {!npcs.length
          ? "Nenhum vínculo registrado pelo Conselho."
          : "Consulte a confiança registrada pelo Conselho."}
      </p>
      <div className="bond-list" aria-live="polite">
        {visible.map((npc) => (
          <article key={npc.id} className="bond-card bond-npc">
            <div className="bond-person">
              <Face photo={npc.photo} name={npc.name} />
              <div>
                <h3>{npc.name}</h3>
                {roles[npc.id] && <p>{roles[npc.id]}</p>}
              </div>
            </div>
            {npc.score == null ? (
              <p className="muted">Ainda não há vínculo registrado com este NPC.</p>
            ) : (
              <Scale score={npc.score} />
            )}
          </article>
        ))}
      </div>
    </>
  );
}

export function Relationships({ data, pc, roles }: { data: Bonds; pc: string } & Roles) {
  const [peer, setPeer] = useState("");
  const linked = data.players.filter((p) => p.kind);
  const target = data.players.find((c) => c.id === peer);
  return (
    <>
      <div className="split">
        <section className="panel silver-frame stack">
          <h2>Vínculos com NPCs</h2>
          <NpcLookup npcs={data.npcs} roles={roles} />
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
