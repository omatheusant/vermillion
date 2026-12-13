"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Download, Loader2 } from "lucide-react";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { Bat } from "@/app/app/night-air";
import { OrnateFrame } from "./ornate-frame";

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

  const width = Math.max(1, Math.floor(containerWidth * scale));
  const changePage = () => {
    const value = Number(pageInput);
    goToPage(Number.isInteger(value) && pageInput.trim() ? value : pageNumber);
  };

  return (
    <div>
      <div className="reader-toolbar reader-width" role="group" aria-label="Ferramentas de leitura">
        <OrnateFrame size="sm" className="reader-corners" />
        <span className="reader-gem" aria-hidden="true" />
        <div className="reader-controls">
          <button type="button" onClick={() => goToPage(pageNumber - 1)}
            disabled={pageNumber <= 1} aria-label="Página anterior">
            <ChevronLeft />
          </button>
          <form onSubmit={(e) => { e.preventDefault(); changePage(); }}>
            <input
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={changePage}
              inputMode="numeric"
              disabled={!numPages}
              aria-label="Ir para a página"
            />
            <span aria-live="polite">de {numPages || "…"}</span>
          </form>
          <button type="button" onClick={() => goToPage(pageNumber + 1)}
            disabled={pageNumber >= numPages} aria-label="Próxima página">
            <ChevronRight />
          </button>
        </div>
        <span className="reader-separator" aria-hidden="true" />
        <div className="reader-controls reader-zoom">
          <button type="button" onClick={() => setScale(scale - SCALE_STEP)}
            disabled={scale <= MIN_SCALE} aria-label="Diminuir zoom">
            <ZoomOut />
          </button>
          <select aria-label="Porcentagem de zoom" value={scale} onChange={(e) => setScale(Number(e.target.value))}>
            {Array.from({ length: 1 + (MAX_SCALE - MIN_SCALE) / SCALE_STEP }, (_, i) => {
              const zoom = MIN_SCALE + i * SCALE_STEP;
              return <option key={zoom} value={zoom}>{Math.round(zoom * 100)}%</option>;
            })}
          </select>
          <button type="button" onClick={() => setScale(scale + SCALE_STEP)}
            disabled={scale >= MAX_SCALE} aria-label="Aumentar zoom">
            <ZoomIn />
          </button>
        </div>
        <span className="reader-separator" aria-hidden="true" />
        <a href={downloadUrl} download={downloadName} aria-label="Baixar PDF" className="reader-download">
          <Download aria-hidden="true" /> Baixar
        </a>
      </div>

      <div className="reader-measure" ref={containerRef} />
      <div className="reader-stage">
        <FlightLane side="left" />
        <div className="reader-pan" role="region" aria-label="Documento PDF" tabIndex={0}>
          <div className="reader-sheet" style={{ width: width + 28 }}>
            <span className="reader-gem" aria-hidden="true" />
            <span className="reader-gem reader-bottom" aria-hidden="true" />
            <Document
              file={fileUrl}
              options={DOCUMENT_OPTIONS}
              onLoadSuccess={(pdf) => {
                numPagesRef.current = pdf.numPages;
                setNumPages(pdf.numPages);
              }}
              onItemClick={({ pageNumber: targetPage }) => goToPage(targetPage)}
              loading={<LoadingPage />}
              error={<p role="alert">Não foi possível carregar este documento. Tente baixá-lo diretamente.</p>}
            >
              <Page
                key={pageNumber}
                pageNumber={pageNumber}
                width={width}
                loading={<LoadingPage />}
                error={<p role="alert">Não foi possível exibir esta página.</p>}
              />
            </Document>
          </div>
        </div>
        <FlightLane side="right" />
      </div>
    </div>
  );
}

function LoadingPage() {
  return <div className="reader-loading" role="status"><Loader2 className="motion-safe:animate-spin" /><span className="sr-only">Carregando página</span></div>;
}

// A própria largura do documento reserva a área central, inclusive durante o zoom.
const FlightLane = memo(function FlightLane({ side }: { side: "left" | "right" }) {
  const first = side === "left" ? 0 : 2;
  return (
    <div className={`reader-lane reader-${side}`} aria-hidden="true">
      <div className="reader-flight">
        <Bat index={first} />
        <Bat index={first + 1} />
      </div>
    </div>
  );
});
