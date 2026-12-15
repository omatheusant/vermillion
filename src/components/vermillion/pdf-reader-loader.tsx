"use client";

import dynamic from "next/dynamic";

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
    loading: () => <span className="sr-only" role="status">Abrindo leitor</span>,
  }
);
