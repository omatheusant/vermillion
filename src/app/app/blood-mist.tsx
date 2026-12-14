"use client";

import { useEffect, useRef } from "react";
import { MIST_FRAME_MS, paint } from "./blood-mist-paint";

/**
 * Um canvas só pode ser transferido uma vez; em dev o StrictMode monta o
 * efeito duas vezes. O worker fica associado ao canvas e só é encerrado se
 * a desmontagem for real (o encerramento é adiado um tick e cancelado se
 * o efeito voltar a montar).
 */
const workers = new WeakMap<HTMLCanvasElement, { worker: Worker; stop?: ReturnType<typeof setTimeout> }>();

function canUseWorker(canvas: HTMLCanvasElement) {
  return typeof Worker !== "undefined" && typeof canvas.transferControlToOffscreen === "function";
}

export function BloodMist() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const shouldRun = () => !reduced.matches && !document.hidden;

    // Caminho principal: desenho num Web Worker, fora da thread principal.
    if (workers.has(canvas) || canUseWorker(canvas)) {
      let entry = workers.get(canvas);
      if (entry) {
        clearTimeout(entry.stop);
      } else {
        const worker = new Worker(new URL("./blood-mist.worker.ts", import.meta.url), { type: "module" });
        const offscreen = canvas.transferControlToOffscreen();
        worker.postMessage({ type: "init", canvas: offscreen }, [offscreen]);
        entry = { worker };
        workers.set(canvas, entry);
      }
      const { worker } = entry;
      const resume = () => worker.postMessage({ type: "run", running: shouldRun() });
      const observer = new ResizeObserver(([e]) =>
        worker.postMessage({
          type: "resize",
          width: Math.round(e.contentRect.width),
          height: Math.round(e.contentRect.height),
        }),
      );
      observer.observe(canvas);
      reduced.addEventListener("change", resume);
      document.addEventListener("visibilitychange", resume);
      resume();
      return () => {
        observer.disconnect();
        reduced.removeEventListener("change", resume);
        document.removeEventListener("visibilitychange", resume);
        worker.postMessage({ type: "run", running: false });
        const current = workers.get(canvas);
        if (current)
          current.stop = setTimeout(() => {
            current.worker.terminate();
            workers.delete(canvas);
          });
      };
    }

    // Reserva (sem OffscreenCanvas): o mesmo desenho na thread principal.
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    let elapsed = 0;
    let last = 0;

    const tick = (now: number) => {
      if (now - last >= MIST_FRAME_MS) {
        elapsed += Math.min(now - last, 100) / 1000;
        last = now;
        paint(ctx, canvas.width, canvas.height, elapsed);
      }
      frame = requestAnimationFrame(tick);
    };

    function resume() {
      cancelAnimationFrame(frame);
      if (shouldRun()) frame = requestAnimationFrame(tick);
    }

    const observer = new ResizeObserver(([entry]) => {
      canvas.width = Math.round(entry.contentRect.width);
      canvas.height = Math.round(entry.contentRect.height);
    });
    observer.observe(canvas);
    reduced.addEventListener("change", resume);
    document.addEventListener("visibilitychange", resume);
    resume();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reduced.removeEventListener("change", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, []);

  return <canvas ref={ref} className="night-mist" />;
}
