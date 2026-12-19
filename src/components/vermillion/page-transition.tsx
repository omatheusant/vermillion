import type { ReactNode } from "react";
import styles from "./page-transition.module.css";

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
  return (
    <div className={styles.entry} style={{ animationDelay: `${delay}s` }}>
      {children}
    </div>
  );
}
