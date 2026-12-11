"use client";

import { useEffect, type RefObject } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

/**
 * Publica o progresso de rolagem de um elemento como variáveis CSS no
 * próprio elemento, para que as camadas filhas calculem o transform só
 * em CSS (sem re-render do React a cada frame):
 *
 * - `--scroll-y`: pixels rolados desde que o topo do elemento passou o
 *   topo da viewport (0 antes disso).
 * - `--progress`: 0 quando o elemento entra pela base da viewport, 1
 *   quando sai pelo topo.
 * - `--exit`: 0 com o topo do elemento no topo da viewport, 1 quando o
 *   elemento inteiro já saiu por cima (útil para o hero, que já nasce
 *   visível).
 *
 * Um único listener de scroll com rAF por elemento, sem loop ocioso.
 * Sob `prefers-reduced-motion` nada é publicado e as camadas ficam
 * estáticas (os `calc()` caem nos valores padrão 0).
 */
export function useScrollProgress(ref: RefObject<HTMLElement | null>) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion) return;

    let ticking = false;
    function update() {
      ticking = false;
      const rect = el!.getBoundingClientRect();
      const vh = window.innerHeight;
      const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
      const scrolled = Math.max(0, -rect.top);
      el!.style.setProperty("--progress", progress.toFixed(4));
      el!.style.setProperty("--scroll-y", `${scrolled.toFixed(1)}px`);
      el!.style.setProperty("--exit", Math.min(1, scrolled / Math.max(1, rect.height)).toFixed(4));
    }
    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      el.style.removeProperty("--progress");
      el.style.removeProperty("--scroll-y");
      el.style.removeProperty("--exit");
    };
  }, [ref, reducedMotion]);
}
