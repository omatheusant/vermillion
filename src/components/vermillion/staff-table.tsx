import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Casco de tabela compartilhado pelas listas do Conselho (Personagens,
 * Jogadores, Fila) — cabeçalho tracked uppercase, linhas com hover sutil
 * e números tabulares, consistente com o resto do produto sem recriar
 * a mesma sopa de classes em cada página.
 */
export function StaffTable({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-sm border border-border">
      <table className="w-full min-w-[640px] border-collapse text-sm">{children}</table>
    </div>
  );
}

export function StaffTableHead({ columns }: { columns: string[] }) {
  return (
    <thead>
      <tr className="border-b border-border bg-surface-ebony/60">
        {columns.map((col) => (
          <th
            key={col}
            className="px-4 py-3 text-left font-badge text-[0.65rem] font-normal uppercase tracking-[0.1em] text-ink-muted"
          >
            {col}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export function StaffTableRow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <tr className={cn("border-b border-border/60 transition-colors last:border-b-0 hover:bg-surface-wine/50", className)}>
      {children}
    </tr>
  );
}

export function StaffTableCell({
  children,
  className,
  colSpan,
}: {
  children: ReactNode;
  className?: string;
  colSpan?: number;
}) {
  return (
    <td colSpan={colSpan} className={cn("px-4 py-3 align-middle text-foreground", className)}>
      {children}
    </td>
  );
}

export function StaffEmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-sm border border-dashed border-border px-6 py-10 text-center text-sm text-ink-muted">
      {children}
    </div>
  );
}
