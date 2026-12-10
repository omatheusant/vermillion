"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

/**
 * Carrega o PdfReader só no cliente: pdfjs-dist toca `document`/`window`
 * no escopo do módulo, o que derruba a renderização SSR se importado
 * direto num componente "use client" comum (Next ainda executa o módulo
 * no servidor para gerar o HTML inicial).
 */
export const PdfReader = dynamic(
  () => import("./pdf-reader").then((mod) => mod.PdfReader),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[70vh] items-center justify-center rounded-sm border border-border bg-card">
        <Loader2 className="size-6 animate-spin text-ink-muted" aria-hidden="true" />
      </div>
    ),
  }
);
