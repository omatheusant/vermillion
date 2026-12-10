"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Download, Loader2 } from "lucide-react";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { cn } from "@/lib/utils";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

// Referência estável (react-pdf recarrega o documento se o objeto de
// options mudar de identidade a cada render). Necessário para glifos de
// ligadura (ex.: "fi") resolverem corretamente — sem isso, pdf.js cai em
// fallback de fonte e renderiza caixas vazias no lugar do glifo.
const DOCUMENT_OPTIONS = {
  cMapUrl: "/pdfjs/cmaps/",
  standardFontDataUrl: "/pdfjs/standard_fonts/",
};

const MIN_SCALE = 0.75;
const MAX_SCALE = 2;
const SCALE_STEP = 0.25;
const READING_WIDTH = 760;

/**
 * Leitor embutido do Acervo — renderiza o PDF página a página com
 * pdf.js. Só é carregado no cliente (ver pdf-reader-loader.tsx): o
 * pacote toca APIs de browser no escopo do módulo e quebra em SSR.
 */
export function PdfReader({
  fileUrl,
  downloadUrl,
  downloadName,
}: {
  fileUrl: string;
  downloadUrl: string;
  downloadName: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [numPages, setNumPages] = useState(0);
  // react-pdf's <Document> captures `onItemClick` only on its first
  // render (internal `useRef` closure) — links clicked later would
  // still call a stale `goToPage` that saw `numPages = 0`. A ref sidesteps
  // that: it's read at call time, not closure-creation time, so it's
  // always current no matter how stale the surrounding closure is.
  const numPagesRef = useRef(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [scale, setScale] = useState(1);
  const [containerWidth, setContainerWidth] = useState(READING_WIDTH);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width) setContainerWidth(Math.min(width, READING_WIDTH));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const goToPage = useCallback((page: number) => {
    const clamped = Math.min(Math.max(1, page), numPagesRef.current || 1);
    setPageNumber(clamped);
    setPageInput(String(clamped));
  }, []);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-border bg-card px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goToPage(pageNumber - 1)}
            disabled={pageNumber <= 1}
            className="rounded-sm border border-border p-1.5 text-ink-muted transition-colors hover:text-foreground disabled:opacity-30"
            aria-label="Página anterior"
          >
            <ChevronLeft className="size-4" />
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              goToPage(Number(pageInput));
            }}
            className="flex items-center gap-1.5 font-badge text-xs text-ink-muted"
          >
            <input
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={() => goToPage(Number(pageInput))}
              inputMode="numeric"
              className="w-10 rounded-sm border border-border bg-background px-1.5 py-1 text-center text-foreground"
              aria-label="Ir para a página"
            />
            <span>de {numPages || "…"}</span>
          </form>
          <button
            type="button"
            onClick={() => goToPage(pageNumber + 1)}
            disabled={pageNumber >= numPages}
            className="rounded-sm border border-border p-1.5 text-ink-muted transition-colors hover:text-foreground disabled:opacity-30"
            aria-label="Próxima página"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(MIN_SCALE, s - SCALE_STEP))}
            disabled={scale <= MIN_SCALE}
            className="rounded-sm border border-border p-1.5 text-ink-muted transition-colors hover:text-foreground disabled:opacity-30"
            aria-label="Diminuir zoom"
          >
            <ZoomOut className="size-4" />
          </button>
          <span className="w-10 text-center text-xs text-ink-muted">{Math.round(scale * 100)}%</span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(MAX_SCALE, s + SCALE_STEP))}
            disabled={scale >= MAX_SCALE}
            className="rounded-sm border border-border p-1.5 text-ink-muted transition-colors hover:text-foreground disabled:opacity-30"
            aria-label="Aumentar zoom"
          >
            <ZoomIn className="size-4" />
          </button>
          <a
            href={downloadUrl}
            download={downloadName}
            className="ml-2 flex items-center gap-1.5 rounded-sm border border-ornament-gold/50 px-3 py-1.5 font-badge text-xs uppercase tracking-[0.1em] text-ornament-gold transition-colors hover:bg-ornament-gold/10"
          >
            <Download className="size-3.5" />
            Baixar
          </a>
        </div>
      </div>

      <div
        ref={containerRef}
        className={cn(
          "flex justify-center overflow-auto rounded-sm border border-border bg-surface-wine p-4",
          status === "error" && "items-center"
        )}
      >
        <Document
          file={fileUrl}
          options={DOCUMENT_OPTIONS}
          onLoadSuccess={(pdf) => {
            numPagesRef.current = pdf.numPages;
            setNumPages(pdf.numPages);
            setStatus("ready");
          }}
          onLoadError={() => setStatus("error")}
          onItemClick={({ pageNumber: targetPage }) => goToPage(targetPage)}
          loading={
            <div className="flex h-[70vh] items-center justify-center">
              <Loader2 className="size-6 animate-spin text-ink-muted" aria-hidden="true" />
            </div>
          }
          error={
            <p className="py-24 text-sm text-ink-muted">
              Não foi possível carregar este documento. Tente baixá-lo diretamente.
            </p>
          }
        >
          <Page
            pageNumber={pageNumber}
            width={containerWidth * scale}
            className="shadow-[0_18px_52px_-16px_rgba(0,0,0,0.6)]"
          />
        </Document>
      </div>
    </div>
  );
}
