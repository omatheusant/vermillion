"use client";

import { useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

/**
 * Fade + leve deslocamento vertical na entrada de seção/página.
 * Duração dentro da janela 180–420ms definida em docs/DESIGN_SYSTEM.md §5.
 */
export function PageTransition({
  children,
  delay = 0,
}: {
  children: ReactNode;
  delay?: number;
}) {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <>{children}</>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, transform: "translateY(14px)", filter: "blur(6px)" }}
      animate={{ opacity: 1, transform: "translateY(0px)", filter: "blur(0px)" }}
      transition={{ duration: 0.7, ease: [0.23, 1, 0.32, 1], delay }}
    >
      {children}
    </motion.div>
  );
}

export function RouteFade() {
  const path = usePathname();
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const fade = document.getElementById("conteudo")?.animate(
      [{ opacity: 0.28 }, { opacity: 1 }],
      { duration: 380, easing: "cubic-bezier(.22,.68,.28,1)" },
    );
    return () => fade?.cancel();
  }, [path]);
  return null;
}
