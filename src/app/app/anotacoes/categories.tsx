import { useState } from "react";
import {
  Feather,
  Moon,
  Star,
  Wine,
  Heart,
  KeyRound,
  Skull,
  Scroll,
  Castle,
  Eye,
  Rose,
  BookOpen,
  Plus,
  ChevronUp,
  ChevronDown,
  Ellipsis,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const icons = { Feather, Moon, Star, Wine, Heart, KeyRound, Skull, Scroll, Castle, Eye, Rose, BookOpen };
export type Category = { name: string; icon: string };
export function Categories({
  pc,
  groups,
  counts,
  active,
  select,
  changed,
  available,
}: {
  pc: string;
  groups: Category[];
  counts: Map<string, number>;
  active: string | null;
  select: (name: string) => void;
  changed: (groups: Category[], from: string, to: string) => void;
  available: boolean;
}) {
  const [editing, edit] = useState<Category>(),
    [label, name] = useState(""),
    [icon, choose] = useState("Feather"),
    [waiting, wait] = useState(false),
    [error, warn] = useState("");
  function start(group: Category) {
    edit(group);
    name(group.name);
    choose(group.icon);
    warn("");
  }
  async function save(op: string, original = editing?.name ?? "") {
    if (op === "delete" && !confirm("Excluir a categoria? As anotações ficarão sem categoria.")) return;
    wait(true);
    warn("");
    try {
      const result = await createClient().rpc("vm_journal_categories", {
        op,
        p: { pc, original, name: label.trim(), icon },
      });
      if (result.error || !result.data) throw Error();
      changed(
        result.data as Category[],
        original,
        op === "delete" ? "" : op === "rename" ? label.trim() : original,
      );
      edit(undefined);
    } catch {
      warn("Não foi possível alterar a categoria. Confira o nome e tente novamente.");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      {groups.map((g, i) => {
        const Icon = Object.hasOwn(icons, g.icon) ? icons[g.icon as keyof typeof icons] : Feather;
        return (
          <div className="diary-category" key={g.name}>
            <button aria-pressed={active === g.name} onClick={() => select(g.name)}>
              <Icon />
              {g.name}
              <small>({counts.get(g.name) ?? 0})</small>
            </button>
            {available && (
              <button title={"Editar " + g.name} aria-label={"Editar " + g.name} onClick={() => start(g)}>
                <Ellipsis />
              </button>
            )}
            {editing?.name === g.name && (
              <div>
                <button disabled={waiting || !i} aria-label="Subir" onClick={() => save("up", g.name)}>
                  <ChevronUp />
                </button>
                <button
                  disabled={waiting || i === groups.length - 1}
                  aria-label="Descer"
                  onClick={() => save("down", g.name)}
                >
                  <ChevronDown />
                </button>
              </div>
            )}
          </div>
        );
      })}
      {available ? (
        <button className="diary-add" onClick={() => start({ name: "", icon: "Feather" })}>
          <Plus />
          Adicionar categoria…
        </button>
      ) : (
        <small>Organização de categorias indisponível.</small>
      )}
      {editing && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save(editing.name ? "rename" : "create");
          }}
        >
          <input
            aria-label="Nome da categoria"
            autoFocus
            value={label}
            onChange={(e) => name(e.target.value)}
            maxLength={80}
            placeholder="Nome da categoria"
            required
          />
          <div>
            {Object.entries(icons).map(([key, Icon]) => (
              <button
                type="button"
                key={key}
                aria-label={key}
                aria-pressed={icon === key}
                onClick={() => choose(key)}
              >
                <Icon />
              </button>
            ))}
          </div>
          <div>
            <button disabled={waiting || !label.trim()}>Salvar</button>
            <button type="button" onClick={() => edit(undefined)}>
              Cancelar
            </button>
            {editing.name && (
              <button
                type="button"
                disabled={waiting}
                aria-label="Excluir categoria"
                onClick={() => save("delete")}
              >
                <Trash2 />
              </button>
            )}
          </div>
        </form>
      )}
      {error && <small role="alert">{error}</small>}
    </>
  );
}
