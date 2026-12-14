"use client";

import { useEffect, useLayoutEffect, useRef, useState, ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * Transição entre páginas — "revelação cinematográfica" (DESIGN.md,
 * Components › Route Reveal). A página que sai se apaga como uma vela;
 * a que chega emerge do escuro com um ajuste de foco, e o carmesim só
 * satura no fim. As keyframes vivem em globals.css (`vt-*`).
 *
 * Caminho principal: <ViewTransition> do React — navegações por <Link>
 * e router.push já são transitions. Só anima quando o *pathname* muda:
 * router.refresh() depois de uma server action, troca de ?query e
 * revalidações ficam com `update="none"` e não piscam a página.
 *
 * Caminho de reserva: voltar/avançar do navegador e o 2º passo de um
 * redirect do servidor trocam a página fora de uma transition, sem View
 * Transition. Nesses casos a cena nova emerge do preto via Web
 * Animations — só opacidade, para não criar containing block e deslocar
 * elementos `fixed` dentro do conteúdo.
 *
 * Cabeçalho, cursor e controles de áudio têm view-transition-name
 * próprio e ficam fora da captura: continuam vivos e parados.
 */
const FALLBACK_TARGETS = "#conteudo, .site-footer, [data-page-backdrop]";

export function RouteReveal({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [route, setRoute] = useState({ path: pathname, reveal: false });
  const lastPath = useRef(pathname);

  // Estado derivado da renderização anterior: o render da navegação já
  // sai com a classe certa, no mesmo commit da transição.
  if (route.path !== pathname) {
    setRoute({ path: pathname, reveal: true });
  }

  // Desarma depois do commit para que o próximo refresh não anime.
  useEffect(() => {
    if (!route.reveal) return;
    const id = requestAnimationFrame(() => setRoute((r) => ({ ...r, reveal: false })));
    return () => cancelAnimationFrame(id);
  }, [route.reveal]);

  useLayoutEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    const root = document.documentElement;
    // Dentro de uma View Transition o CSS já cuida da cena.
    if (root.matches(":active-view-transition")) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const style = getComputedStyle(root);
    const animations = [...document.querySelectorAll<HTMLElement>(FALLBACK_TARGETS)].map((el) =>
      el.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: reduced ? 160 : parseFloat(style.getPropertyValue("--vt-enter")) || 520,
        easing: reduced ? "linear" : style.getPropertyValue("--ease-reveal").trim() || "ease-out",
      }),
    );
    return () => animations.forEach((a) => a.cancel());
  }, [pathname]);

  return (
    <ViewTransition default="none" update={route.reveal ? "vt-reveal" : "none"}>
      {children}
    </ViewTransition>
  );
}
