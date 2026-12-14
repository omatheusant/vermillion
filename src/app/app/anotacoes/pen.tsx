import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, Feather, RotateCcw, X } from "lucide-react";
import { families } from "./fonts";
import { styles, inks, standard, type Handwriting } from "./handwriting";
import { saveHandwriting } from "./save-handwriting";

export function usePen(pc: string, initial: Handwriting) {
  const [value, set] = useState(initial);
  const [open, toggle] = useState(false);
  const [status, report] = useState<"saving" | "saved" | "error" | "idle">("idle");
  const pending = useRef<Handwriting | null>(null);
  const running = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const trigger = useRef<HTMLButtonElement>(null);
  const flush = useCallback(async () => {
    if (running.current || !pending.current) return;
    running.current = true;
    try {
      while (pending.current) {
        const next: Handwriting = pending.current;
        if (!(await saveHandwriting(pc, next))) throw Error();
        if (next === pending.current) pending.current = null;
      }
      report("saved");
    } catch {
      report("error");
    } finally {
      running.current = false;
    }
  }, [pc]);
  useEffect(() => {
    const guard = (e: BeforeUnloadEvent) => {
      if (pending.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => {
      window.removeEventListener("beforeunload", guard);
      clearTimeout(timer.current);
      void flush();
    };
  }, [flush]);
  function change(next: Handwriting) {
    pending.current = next;
    set(next);
    report("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 300);
  }
  function close() {
    toggle(false);
    void flush();
    trigger.current?.focus();
  }
  const style = {
    "--diary-title": families["Great Vibes"],
    "--diary-ink": families.Caveat,
    "--writing": families[value.font],
    "--ink-color": inks[value.ink],
    "--ink-scale": value.size / 100,
  } as CSSProperties;
  const button = (
    <button
      className="diary-customize" ref={trigger}
      title="Personalizar caligrafia"
      aria-label="Personalizar caligrafia"
      aria-expanded={open}
      aria-controls={open ? "diary-pen" : undefined}
      onClick={() => (open ? close() : toggle(true))}
    >
      <Feather /> Personalizar caligrafia
    </button>
  );
  const panel = open ? (
    <section
      className="silver-frame diary-pen"
      id="diary-pen"
      aria-label="Personalizar caligrafia"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <div>
        <strong>Personalizar caligrafia</strong>
        <button aria-label="Fechar painel" onClick={close}>
          <X />
        </button>
      </div>
      <label>
        Caligrafia
        <select
          autoFocus
          value={value.font}
          onChange={(e) => change({ ...value, font: e.target.value as Handwriting["font"] })}
        >
          {Object.entries(styles).map(([group, fonts]) => (
            <optgroup key={group} label={group}>
              {fonts.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <p>A eternidade é longa demais para confiar todos os nossos segredos à memória.</p>
      <label>
        Tamanho da letra · {value.size}%
        <input
          type="range"
          min="80"
          max="135"
          step="5"
          value={value.size}
          onChange={(e) => change({ ...value, size: e.target.valueAsNumber })}
        />
      </label>
      <fieldset>
        <legend>Cor da tinta · {value.ink}</legend>
        {Object.entries(inks).map(([name, color]) => (
          <button
            key={name}
            title={name}
            aria-label={name}
            aria-pressed={value.ink === name}
            style={{ background: color }}
            onClick={() => change({ ...value, ink: name as Handwriting["ink"] })}
          >
            {value.ink === name && <Check />}
          </button>
        ))}
      </fieldset>
      <div>
        <button onClick={() => change(standard)}>
          <RotateCcw /> Restaurar padrão
        </button>
        <small role="status">{status === "saving" ? "Salvando…" : status === "saved" ? "Salvo" : ""}</small>
      </div>
    </section>
  ) : null;
  return {
    style,
    button,
    panel,
    value,
    error:
      status === "error" ? (
        <button onClick={() => void flush()}>Falha ao salvar a caligrafia. Tentar novamente</button>
      ) : null,
  };
}
