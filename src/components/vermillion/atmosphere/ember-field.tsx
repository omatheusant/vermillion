"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface Ember {
  x: number;
  y: number;
  r: number;
  vy: number;
  sway: number;
  phase: number;
  life: number;
  maxLife: number;
  hue: 0 | 1;
}

/**
 * Brasas subindo — Canvas 2D puro, sem biblioteca. Só roda enquanto o
 * elemento está visível na tela e a aba está ativa (IntersectionObserver
 * + visibilitychange); sob `prefers-reduced-motion` nem monta.
 * Cores só da paleta: vermelho vivo e prata (`--ornament-gold` vale prata).
 */
export function EmberField({ density = 1, className }: { density?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const styles = getComputedStyle(document.documentElement);
    const colors = [
      styles.getPropertyValue("--accent-crimson-bright").trim() || "#d6445c",
      styles.getPropertyValue("--ornament-gold").trim() || "#c0c0c0",
    ];

    let w = 0;
    let h = 0;
    let embers: Ember[] = [];
    let raf = 0;
    let running = false;
    let visible = false;
    let last = performance.now();

    function spawn(initial = false): Ember {
      const maxLife = 6 + Math.random() * 8;
      return {
        x: Math.random() * w,
        y: initial ? Math.random() * h : h + 10,
        r: 0.6 + Math.random() * 1.8,
        vy: 14 + Math.random() * 30,
        sway: 6 + Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
        life: initial ? Math.random() * maxLife : 0,
        maxLife,
        hue: Math.random() > 0.78 ? 1 : 0,
      };
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas!.clientWidth;
      h = canvas!.clientHeight;
      canvas!.width = Math.round(w * dpr);
      canvas!.height = Math.round(h * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(90, (w * h) / 22000) * density);
      embers = Array.from({ length: count }, () => spawn(true));
    }

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx!.clearRect(0, 0, w, h);
      ctx!.globalCompositeOperation = "lighter";
      for (let i = 0; i < embers.length; i++) {
        const e = embers[i];
        e.life += dt;
        e.y -= e.vy * dt;
        e.phase += dt * 0.8;
        if (e.life > e.maxLife || e.y < -10) {
          embers[i] = spawn();
          continue;
        }
        const t = e.life / e.maxLife;
        const alpha = Math.sin(Math.PI * t) * 0.85;
        const x = e.x + Math.sin(e.phase) * e.sway;
        const glow = ctx!.createRadialGradient(x, e.y, 0, x, e.y, e.r * 5);
        glow.addColorStop(0, colors[e.hue]);
        glow.addColorStop(1, "transparent");
        ctx!.globalAlpha = alpha * 0.35;
        ctx!.fillStyle = glow;
        ctx!.beginPath();
        ctx!.arc(x, e.y, e.r * 5, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.globalAlpha = alpha;
        ctx!.fillStyle = colors[e.hue];
        ctx!.beginPath();
        ctx!.arc(x, e.y, e.r, 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.globalAlpha = 1;
      ctx!.globalCompositeOperation = "source-over";
      raf = requestAnimationFrame(frame);
    }

    function sync() {
      const shouldRun = visible && document.visibilityState === "visible";
      if (shouldRun && !running) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    }

    resize();
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    io.observe(canvas);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    document.addEventListener("visibilitychange", sync);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [density, reducedMotion]);

  if (reducedMotion) return null;
  return <canvas ref={ref} aria-hidden="true" className={cn("pointer-events-none absolute inset-0 size-full", className)} />;
}
