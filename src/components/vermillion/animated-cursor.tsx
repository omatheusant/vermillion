"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

const FINE_POINTER = "(pointer: fine)";
const subscribeFine = (cb: () => void) => {
  const mql = window.matchMedia(FINE_POINTER);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
};

const TEXT_FIELD =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]):not([type="submit"]):not([type="button"]), textarea, [contenteditable="true"]';
const INTERACTIVE = 'a, button, [role="button"], [role="slider"], [role="tab"], [role="option"], label[for], select, summary';

/**
 * Cursor animado (gota de sangue escorrendo da ponta da seta). Navegadores
 * não animam GIF/WebP na propriedade CSS `cursor`, então a arte é
 * desenhada num elemento que segue o ponteiro, com o cursor nativo
 * escondido.
 *
 * - Só com mouse/trackpad (`pointer: fine`); em toque não há cursor.
 *   Aparece animado mesmo com `prefers-reduced-motion` (pedido do dono
 *   do projeto: é um elemento de marca pequeno, não movimento de tela);
 *   sob essa preferência só as transições de hover/clique ficam
 *   instantâneas (regra global em globals.css).
 * - Sobre campos de texto, some e devolve o cursor de texto nativo.
 * - Sobre algo clicável cresce um pouco; ao pressionar, afunda — o sinal
 *   de "clicável" que a mãozinha nativa daria.
 * - Posição aplicada direto no `transform` (sem re-render do React).
 */
export function AnimatedCursor() {
  const ref = useRef<HTMLDivElement>(null);
  const finePointer = useSyncExternalStore(
    subscribeFine,
    () => window.matchMedia(FINE_POINTER).matches,
    () => false
  );
  const enabled = finePointer;

  useEffect(() => {
    if (!enabled) return;
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    root.classList.add("animated-cursor");

    function onMove(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      el!.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      const target = e.target instanceof Element ? e.target : null;
      const overText = Boolean(target?.closest(TEXT_FIELD));
      el!.dataset.state = overText ? "hidden" : target?.closest(INTERACTIVE) ? "hover" : "idle";
    }
    function onDown() {
      el!.dataset.pressed = "true";
    }
    function onUp() {
      delete el!.dataset.pressed;
    }
    function onLeave(e: PointerEvent) {
      if (!e.relatedTarget) el!.dataset.state = "hidden";
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("pointerout", onLeave);
    return () => {
      root.classList.remove("animated-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerout", onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-state="hidden"
      className="vermillion-cursor pointer-events-none fixed top-0 left-0 z-[9999]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- WebP animado; next/image não traz ganho aqui */}
      <img src="/cursors/vermillion-cursor.webp" alt="" width={18} height={28} draggable={false} />
    </div>
  );
}
