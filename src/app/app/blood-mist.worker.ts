/// <reference lib="webworker" />
import { MIST_FRAME_MS, paint } from "./blood-mist-paint";

/**
 * Pinta a névoa num OffscreenCanvas transferido pelo componente: os ~300
 * traços por quadro saem da thread principal, que fica livre para rolagem,
 * cliques e as demais animações.
 */
let canvas: OffscreenCanvas | null = null;
let ctx: OffscreenCanvasRenderingContext2D | null = null;
let running = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let elapsed = 0;
let last = 0;

const raf: (cb: (now: number) => void) => unknown =
  typeof self.requestAnimationFrame === "function"
    ? (cb) => self.requestAnimationFrame(cb)
    : (cb) => (timer = setTimeout(() => cb(performance.now()), MIST_FRAME_MS));

function tick(now: number) {
  if (!running || !canvas || !ctx) return;
  if (now - last >= MIST_FRAME_MS) {
    elapsed += Math.min(now - last, 100) / 1000;
    last = now;
    paint(ctx, canvas.width, canvas.height, elapsed);
  }
  raf(tick);
}

type Message =
  | { type: "init"; canvas: OffscreenCanvas }
  | { type: "resize"; width: number; height: number }
  | { type: "run"; running: boolean };

self.onmessage = ({ data }: MessageEvent<Message>) => {
  if (data.type === "init") {
    canvas = data.canvas;
    ctx = canvas.getContext("2d");
  } else if (data.type === "resize" && canvas) {
    canvas.width = data.width;
    canvas.height = data.height;
  } else if (data.type === "run") {
    const wasRunning = running;
    running = data.running;
    clearTimeout(timer);
    if (running && !wasRunning) {
      last = performance.now();
      raf(tick);
    }
  }
};
