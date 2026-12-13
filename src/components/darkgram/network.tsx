"use client";
import Link from "next/link";
import { createContext, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { changeNetwork } from "@/lib/darkgram-actions";
import type { getNetwork } from "@/lib/darkgram";
import { DarkgramAvatar } from "./darkgram-avatar";
import type { DarkgramProfile } from "@/lib/darkgram-types";

export const Requested = createContext<string[]>([]);
export function NetworkProvider({ requested, children }: { requested: string[]; children: React.ReactNode }) {
  return <Requested.Provider value={requested}>{children}</Requested.Provider>;
}

export function Network({
  profile,
  network,
  requestsOnly = false,
}: {
  profile: DarkgramProfile;
  network: Awaited<ReturnType<typeof getNetwork>>;
  requestsOnly?: boolean;
}) {
  const router = useRouter();
  const [busy, run] = useTransition();
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [members, setMembers] = useState(network.friends);
  function change(op: string, target?: string) {
    if (
      op === "public" &&
      !confirm(
        "Ao abrir a conta, as solicitações pendentes serão aceitas e as publicações ficarão visíveis para a crônica. Continuar?",
      )
    )
      return;
    run(async () => {
      const error = await changeNetwork(profile.id, op, target, op === "friends" ? members : undefined);
      setMessage(error ?? "Alterações salvas.");
      if (!error) router.refresh();
    });
  }
  const row = (p: DarkgramProfile, action?: React.ReactNode) => (
    <div key={p.id} className="flex items-center gap-2 py-2">
      <Link className="flex min-w-0 flex-1 items-center gap-2" href={"/app/darkgram/u/" + p.handle}>
        <DarkgramAvatar profile={p} size="sm" />
        <span className="truncate">
          {p.displayName}
          <small className="block truncate">@{p.handle}</small>
        </span>
      </Link>
      {action}
    </div>
  );
  return (
    <fieldset disabled={busy} className="dg-network">
      {network.pending.length > 0 && (
        <section>
          <h2>Solicitações para seguir</h2>
          {network.pending.map((p) =>
            row(
              p,
              <>
                <button onClick={() => change("accept", p.id)}>Aceitar</button>
                <button onClick={() => change("reject", p.id)}>Recusar</button>
              </>,
            ),
          )}
        </section>
      )}
      {!requestsOnly && (
        <>
          <label>
            <input
              type="checkbox"
              role="switch"
              checked={!!profile.isPrivate}
              onChange={() => change(profile.isPrivate ? "public" : "private")}
            />{" "}
            Conta privada
          </label>
          <p className="text-xs text-zinc-300">
            Somente seguidores aprovados poderão ver seus posts e stories. Cópias já enviadas ao Discord não são recolhidas.
          </p>
          <details>
            <summary>Seguidores ({network.followers.length})</summary>
            {network.followers.map((p) => row(p, <button onClick={() => change("remove", p.id)}>Remover</button>))}
          </details>
          <details>
            <summary>Seguindo ({network.following.length})</summary>
            {network.following.map((p) => row(p, <button onClick={() => change("cancel", p.id)}>Deixar de seguir</button>))}
          </details>
          <details>
            <summary className="text-blue-300">Close Friends ({members.length})</summary>
            <input
              type="search"
              placeholder="Buscar seguidores"
              aria-label="Buscar seguidores"
              className="my-2 w-full rounded border p-2"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {network.followers
              .filter((p) => (p.displayName + " @" + p.handle).toLowerCase().includes(query.toLowerCase()))
              .map((p) =>
                row(
                  p,
                  <input
                    type="checkbox"
                    aria-label={p.handle}
                    checked={members.includes(p.id)}
                    onChange={(e) => setMembers(e.target.checked ? [...members, p.id] : members.filter((id) => id !== p.id))}
                  />,
                ),
              )}
            <button onClick={() => change("friends")}>Salvar Close Friends</button>
          </details>
        </>
      )}
      <span role="status">{message}</span>
    </fieldset>
  );
}
