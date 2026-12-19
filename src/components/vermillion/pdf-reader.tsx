"use client";

import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Download, Loader2 } from "lucide-react";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { Bat } from "@/app/app/night-air";
import { preparePaperSound, turnPaper } from "./turn-paper";
import { OrnateFrame } from "./ornate-frame";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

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
  initialPage = 1,
}: {
  fileUrl: string;
  downloadUrl: string;
  downloadName: string;
  initialPage?: number;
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
  const [shown, setShown] = useState<Sheet | null>(null);
  const [turning, setTurning] = useState<Sheet | null>(null);
  const [documentError, setDocumentError] = useState(false);
  const [failure, setFailure] = useState(false);
  const touch = useRef<React.Touch | null>(null);
  const front = useRef<HTMLDivElement>(null);
  const fold = useRef<HTMLCanvasElement>(null);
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
    if (numPagesRef.current) preparePaperSound();
    setFailure(false);
    setPageNumber(clamped);
    setPageInput(String(clamped));
  }, []);

  const width = Math.max(1, Math.floor(containerWidth * scale));
  // A folha em movimento é imutável. Cliques rápidos atualizam apenas o último destino.
  const goal = turning ?? { page: pageNumber, width };
  const settled = shown?.page === goal.page && shown.width === goal.width;
  const sheets = [goal];
  if (!settled && shown) sheets.push(shown);
  if (settled && !turning) {
    for (const neighbor of [goal.page - 1, goal.page + 1]) {
      if (neighbor >= 1 && neighbor <= numPages) sheets.push({ page: neighbor, width });
    }
  }

  useLayoutEffect(() => {
    if (!turning || !shown || !front.current || !fold.current) return;
    return turnPaper(front.current, fold.current, turning.page < shown.page, () => {
      setShown(turning);
      setTurning(null);
    });
  }, [shown, turning]);

  const activate = useCallback(
    (sheet: Sheet | null) => {
      if (!sheet) {
        setFailure(true);
        if (shown) {
          setPageNumber(shown.page);
          setPageInput(String(shown.page));
        }
      } else if (shown && shown.page !== sheet.page && shown.width === sheet.width) {
        setTurning(sheet);
      } else {
        setShown(sheet);
      }
    },
    [shown],
  );

  const changePage = () => {
    const value = Number(pageInput);
    goToPage(Number.isInteger(value) && pageInput.trim() ? value : pageNumber);
  };

  return (
    <div
      onKeyDown={(event) => {
        if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
        if (event.target instanceof HTMLElement && event.target.closest("input, select, textarea, [contenteditable]")) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          goToPage(pageNumber + (event.key === "ArrowRight" ? 1 : -1));
        }
      }}
    >
      <div className="reader-toolbar reader-width" role="group" aria-label="Ferramentas de leitura">
        {!documentError && !failure && (!numPages || (!settled && !turning)) && (
          <span className="reader-busy" role="status">
            <Loader2 className="motion-safe:animate-spin" />
            <span className="sr-only">Carregando página</span>
          </span>
        )}
        {failure && <span role="alert">Não foi possível exibir esta página.</span>}
        <OrnateFrame size="sm" className="reader-corners" />
        <span className="reader-gem" aria-hidden="true" />
        <div className="reader-controls">
          <button
            type="button"
            onClick={() => goToPage(pageNumber - 1)}
            disabled={pageNumber <= 1}
            aria-label="Página anterior"
          >
            <ChevronLeft />
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              changePage();
            }}
          >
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
          <button
            type="button"
            onClick={() => goToPage(pageNumber + 1)}
            disabled={pageNumber >= numPages}
            aria-label="Próxima página"
          >
            <ChevronRight />
          </button>
        </div>
        <span className="reader-separator" aria-hidden="true" />
        <div className="reader-controls reader-zoom">
          <button
            type="button"
            onClick={() => setScale(scale - SCALE_STEP)}
            disabled={scale <= MIN_SCALE}
            aria-label="Diminuir zoom"
          >
            <ZoomOut />
          </button>
          <select
            aria-label="Porcentagem de zoom"
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
          >
            {Array.from({ length: 1 + (MAX_SCALE - MIN_SCALE) / SCALE_STEP }, (_, i) => {
              const zoom = MIN_SCALE + i * SCALE_STEP;
              return (
                <option key={zoom} value={zoom}>
                  {Math.round(zoom * 100)}%
                </option>
              );
            })}
          </select>
          <button
            type="button"
            onClick={() => setScale(scale + SCALE_STEP)}
            disabled={scale >= MAX_SCALE}
            aria-label="Aumentar zoom"
          >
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
        <div
          className="reader-pan"
          role="region"
          aria-label="Documento PDF"
          tabIndex={0}
          style={{ touchAction: scale <= 1 ? "pan-y pinch-zoom" : "auto" }}
          onTouchStart={(e) => {
            touch.current =
              e.touches.length === 1 && e.currentTarget.scrollWidth <= e.currentTarget.clientWidth
                ? e.touches[0]
                : null;
          }}
          onTouchCancel={() => {
            touch.current = null;
          }}
          onTouchEnd={(e) => {
            const start = touch.current;
            touch.current = null;
            if (!start || window.getSelection()?.isCollapsed === false) return;
            const dx = e.changedTouches[0].clientX - start.clientX;
            const dy = e.changedTouches[0].clientY - start.clientY;
            if (Math.abs(dx) > Math.max(46, Math.abs(dy) * 1.5)) goToPage(pageNumber + (dx < 0 ? 1 : -1));
          }}
        >
          <div
            className="reader-sheet"
            data-turning={turning ? "" : undefined}
            style={{ width: (shown?.width ?? width) + 28 }}
          >
            <span className="reader-gem" aria-hidden="true" />
            <span className="reader-gem reader-bottom" aria-hidden="true" />
            <Document
              // Suspense ocultaria também a folha visível enquanto uma vizinha carrega.
              suspense={false}
              file={fileUrl}
              options={DOCUMENT_OPTIONS}
              onLoadError={() => setDocumentError(true)}
              onLoadSuccess={(pdf) => {
                numPagesRef.current = pdf.numPages;
                setNumPages(pdf.numPages);
                if (initialPage > 1) goToPage(initialPage);
              }}
              onItemClick={({ pageNumber: targetPage }) => goToPage(targetPage)}
              loading={null}
              error={<p role="alert">Não foi possível carregar este documento. Tente baixá-lo diretamente.</p>}
            >
              <div className="reader-stack" style={{ aspectRatio: shown?.ratio ?? Math.SQRT1_2 }}>
                {sheets.map((sheet, index) => {
                  const current = sheet.page === shown?.page && sheet.width === shown.width;
                  const next = index === 0 && !!turning;
                  return (
                    <div
                      key={sheet.page + ":" + sheet.width}
                      ref={current ? front : null}
                      className="reader-leaf"
                      data-visible={current || next || undefined}
                      data-front={current || undefined}
                      inert={!current || !!turning}
                    >
                      <PreparedPage
                        {...sheet}
                        frameRatio={shown?.ratio}
                        requested={index === 0 && !turning && !settled && !failure}
                        active={current || next}
                        activate={activate}
                      />
                    </div>
                  );
                })}
                {turning && <canvas className="reader-fold" ref={fold} aria-hidden />}
              </div>
            </Document>
          </div>
        </div>
        <FlightLane side="right" />
      </div>
    </div>
  );
}

type Sheet = { page: number; width: number; ratio?: number };

function PreparedPage({
  page,
  width,
  frameRatio,
  requested,
  active,
  activate,
}: Sheet & {
  frameRatio?: number;
  requested: boolean;
  active: boolean;
  activate: (sheet: Sheet | null) => void;
}) {
  const [ratio, setRatio] = useState<number | null>(null);
  useLayoutEffect(() => {
    if (!requested || ratio === null) return;
    const id = requestAnimationFrame(() => {
      activate(ratio ? { page, width, ratio: frameRatio ?? ratio } : null);
    });
    return () => cancelAnimationFrame(id);
  }, [requested, page, width, ratio, frameRatio, activate]);

  return (
    <div
      style={{
        transform: ratio && frameRatio && ratio < frameRatio ? "scale(" + ratio / frameRatio + ")" : undefined,
      }}
    >
      <Page
        suspense={false}
        pageNumber={page}
        width={width}
        loading={null}
        error={null}
        renderTextLayer={active}
        renderAnnotationLayer={active}
        onLoadError={() => setRatio(0)}
        onRenderError={() => setRatio(0)}
        onRenderSuccess={(pdfPage) => {
          const viewport = pdfPage.getViewport({ scale: 1 });
          setRatio(viewport.width / viewport.height);
        }}
      />
    </div>
  );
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
