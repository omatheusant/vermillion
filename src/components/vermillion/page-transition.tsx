"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

/**
 * Fade + leve deslocamento vertical na entrada de seções dentro de uma
 * página (a transição *entre* páginas é o RouteReveal, no layout raiz).
 * Duração dentro da janela de docs/DESIGN_SYSTEM.md §5.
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
