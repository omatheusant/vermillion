"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { NpcCarousel } from "./npc-carousel";
import { NpcCard } from "@/components/vermillion/npc-card";
import { NPC_GROUPS, NPC_GROUP_ORDER, type NpcGroup } from "@/lib/npc-groups";
import type { NpcCard as NpcCardData } from "@/lib/npcs";
import { cn } from "@/lib/utils";

/**
 * Lista de NPCs agrupada (A Corte, Domínios...), com busca e filtro de
 * grupo. Mesma peça no Códice (só publicados) e no Conselho (com
 * rascunhos e filtro de situação).
 */
export function NpcBrowser({
  npcs,
  hrefBase,
  council = false,
}: {
  npcs: NpcCardData[];
  hrefBase: string;
  council?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<NpcGroup | "all">("all");
  const [status, setStatus] = useState<"all" | "published" | "draft">("all");

  const groupsPresent = useMemo(() => NPC_GROUP_ORDER.filter((g) => npcs.some((n) => n.group === g)), [npcs]);

  const q = query.trim().toLowerCase();
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (council) return;
    // O recorte do carrossel também conta na interseção, inclusive durante o arraste.
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        entry.target.toggleAttribute("data-in-view", entry.isIntersecting);
      }
    });
    list.current?.querySelectorAll(".npc-art").forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [council, npcs, group, q]);

  const filtered = npcs.filter(
    (n) =>
      (group === "all" || n.group === group) &&
      (status === "all" || n.status === status) &&
      (q === "" ||
        n.name.toLowerCase().includes(q) ||
        (n.role ?? "").toLowerCase().includes(q) ||
        (n.clanName ?? "").toLowerCase().includes(q)),
  );

  return (
    <div ref={list}>
      <div className={council ? "flex flex-col gap-3 lg:flex-row lg:items-center" : "npc-filters"}>
        <label className="relative flex-1 lg:max-w-sm">
          <span className="sr-only">Buscar por nome, cargo ou clã</span>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nome, cargo ou clã"
            className="pl-9"
          />
        </label>
        <div role="group" aria-label="Filtrar por grupo" className="flex flex-wrap gap-1.5">
          <Chip active={group === "all"} onClick={() => setGroup("all")}>
            Todos
          </Chip>
          {groupsPresent.map((g) => (
            <Chip key={g} active={group === g} onClick={() => setGroup(g)}>
              {NPC_GROUPS[g].label}
            </Chip>
          ))}
        </div>
        {council ? (
          <div role="group" aria-label="Filtrar por situação" className="flex gap-1.5 lg:ml-auto">
            <Chip active={status === "all"} onClick={() => setStatus("all")}>
              Todos
            </Chip>
            <Chip active={status === "published"} onClick={() => setStatus("published")}>
              Publicados
            </Chip>
            <Chip active={status === "draft"} onClick={() => setStatus("draft")}>
              Rascunhos
            </Chip>
          </div>
        ) : null}
      </div>

      <p aria-live="polite" className="mt-4 text-xs text-ink-muted tabular">
        {filtered.length} {filtered.length === 1 ? "NPC" : "NPCs"}
      </p>

      {filtered.length === 0 ? (
        <p className="mt-6 rounded-sm border border-dashed border-border/70 px-6 py-14 text-center text-sm text-ink-muted">
          Nenhum NPC com esses filtros.
        </p>
      ) : (
        <div className={council ? "mt-6 space-y-14" : "npc-groups"}>
          {NPC_GROUP_ORDER.filter((g) => filtered.some((n) => n.group === g)).map((g) => council ? (
            <section key={g} aria-labelledby={`grupo-${g}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-border/50 pb-3">
                <h3 id={`grupo-${g}`} className="font-display text-2xl text-foreground">
                  {NPC_GROUPS[g].label}
                </h3>
                <p className="text-sm text-ink-muted">{NPC_GROUPS[g].description}</p>
              </div>
              <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {filtered
                  .filter((n) => n.group === g)
                  .map((n) => (
                    <li key={n.id} className="h-full">
                      <NpcCard npc={n} href={`${hrefBase}/${n.id}`} showStatus />
                    </li>
                  ))}
              </ul>
            </section>
          ) : (
            <NpcCarousel key={g} resetKey={`${group}:${q}`} group={g} npcs={filtered.filter((npc) => npc.group === g)} hrefBase={hrefBase} />
          ))}
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1.5 text-xs transition-colors",
        active ? "border-ornament-gold/60 bg-ornament-gold/10 text-foreground" : "border-border text-ink-muted hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
