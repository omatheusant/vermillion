import { useState } from "react";
import { People, Upload } from "./controls";
import { type Room, type Session } from "./types";
export function Group({ s, r, done }: { s: Session; r?: Room; done: (id: string) => void }) {
  const [title, name] = useState(r?.title ?? ""),
    [description, describe] = useState(r?.description ?? ""),
    [photo, set] = useState<string[]>(r?.photo ? [r.photo] : []),
    [to, invite] = useState<string[]>([]),
    [busy, wait] = useState(false);
  const [rules, change] = useState({
    locked: r?.locked ?? false,
    open_edit: r?.open_edit ?? false,
    open_add: r?.open_add ?? false,
  });
  async function save() {
    wait(true);
    const result = await s.run(r ? "configure" : "group", {
      room: r?.id,
      title,
      description,
      file: photo[0] === r?.photo ? undefined : (photo[0] ?? null),
      to: r ? [] : to,
      ...rules,
    });
    if (result) done(r?.id ?? String(result));
    wait(false);
  }
  return (
    <div className="compose">
      {(!r || r.admin || r.open_edit) && (
        <>
          <input
            aria-label="Nome do grupo"
            value={title}
            placeholder="Nome do grupo"
            maxLength={90}
            onChange={(e) => name(e.target.value)}
          />
          <textarea
            aria-label="Descrição"
            placeholder="Descrição"
            maxLength={600}
            value={description}
            onChange={(e) => describe(e.target.value)}
          />
          <div className="cr">
            <Upload pending={wait} s={s} files={photo} set={set} photo />
          </div>
          {r?.admin &&
            (["locked", "open_add", "open_edit"] as const).map((k, i) => (
              <label key={k}>
                <input type="checkbox" checked={rules[k]} onChange={() => change({ ...rules, [k]: !rules[k] })} />{" "}
                {["Só administradores enviam", "Participantes podem convidar", "Participantes podem editar o grupo"][i]}
              </label>
            ))}
          {r && (
            <button className="wine" disabled={busy || !title.trim()} onClick={save}>
              Salvar alterações
            </button>
          )}
        </>
      )}
      {(!r || r.admin || r.open_add) && (
        <>
          <People s={s} to={to} set={invite} single={!!r} exclude={r?.people.map((m) => m.id)} />
          {r ? (
            <button
              disabled={!to.length}
              onClick={async () => {
                if (await s.run("add", { room: r.id, target: to[0] })) invite([]);
              }}
            >
              Convidar
            </button>
          ) : (
            <button className="wine" disabled={busy || !title.trim()} onClick={save}>
              Criar grupo
            </button>
          )}
        </>
      )}
      {r && (
        <>
          <p>{r.description}</p>
          {r.people.map((m) => (
            <div className="cr" key={m.id}>
              {s.person(m.id).name} {m.admin ? "· Admin" : ""}
              {r.admin && m.id !== s.actor && (
                <>
                  <button onClick={() => s.run("promote", { room: r.id, target: m.id, value: !m.admin })}>
                    {m.admin ? "Rebaixar" : "Promover"}
                  </button>
                  <button
                    onClick={() => confirm("Remover participante?") && s.run("remove", { room: r.id, target: m.id })}
                  >
                    Remover
                  </button>
                </>
              )}
            </div>
          ))}
          <button
            onClick={async () => {
              if (confirm("Sair e perder o acesso ao histórico?") && (await s.run("leave", { room: r.id }))) done("");
            }}
          >
            Sair do grupo
          </button>
        </>
      )}
    </div>
  );
}
