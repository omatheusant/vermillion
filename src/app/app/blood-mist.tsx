"use client";

import { useEffect, useRef } from "react";

const { sin, cos, PI } = Math;

// A sobreposição dos fios nas dobras concentra a cor sem usar desfoque.
function drawWisp(
  ctx: CanvasRenderingContext2D,
  length: number,
  depth: number,
  phase: number,
  time: number,
) {
  const tint = ctx.createLinearGradient(0, 0, length, 0);
  tint.addColorStop(0, "#3d000d00");
  tint.addColorStop(.19, "#50000d99");
  tint.addColorStop(.47 + .12 * sin(time), "#9b001b");
  tint.addColorStop(.76, "#780014bb");
  tint.addColorStop(1, "#50000d00");
  ctx.strokeStyle = tint;

  // A curva central e a torção variam em ritmos diferentes.
  const steps = Math.ceil(length / 6);
  const curve = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const a = u * (8 + .8 * cos(phase)) + phase + .9 * sin(time);
    const b = u * 16 - time + phase;
    const center = .42 * sin(a) + .2 * cos(b) + .055 * sin(2 * b + time);
    const twist = .3 * cos(a + time * .7) + .19 * sin(b) + .07 * sin(2.6 * a - time);
    const fold = .33 * sin(b * .65 + time * 1.3);
    const ripple = 3.4 * a + .6 * sin(b) - time;
    curve.push({ x: u * length, center, twist, fold, wave: sin(ripple), drift: cos(ripple) });
  }

  for (let j = -30; j <= 30; j++) {
    const v = j / 30;
    const sway = .037 * sin(v * 5 + time);
    const curl = .05 * cos(v * 7 - time * .6);
    const separation = .032 * sin(v * 12 + phase);
    const veil = j % 4 === 0;
    ctx.globalAlpha = (.036 + .008 * sin(time + phase)) * (1 - v * v) ** 2 * (veil ? .36 : 1);
    ctx.lineWidth = veil ? 9 + 14 * v * v : 2.6 + 5 * v * v + .9 * sin(v * 13 + time);
    ctx.beginPath();
    for (const { x, center, twist, fold, wave, drift } of curve) {
      const y = center + v * (twist + v * fold) + wave * sway + drift * curl + separation;
      ctx.lineTo(x, depth * y);
    }
    ctx.stroke();
  }
}

function paint(ctx: CanvasRenderingContext2D, width: number, height: number, seconds: number) {
  ctx.clearRect(0, 0, width, height);
  const depth = Math.min(width * .12, height * .11, 110);

  function stream(
    x: number, y: number, angle: number, length: number,
    amplitude: number, phase: number, speed: number,
  ) {
    ctx.save();
    ctx.translate(width * x, height * y);
    ctx.rotate(angle);
    drawWisp(ctx, length, depth * amplitude, phase, seconds * speed);
    ctx.restore();
  }

  stream(-.11, .84, .1, width * .55, 1.1, 2, .16);
  stream(.18, .92, -.02, width * .57, .83, 5, .11);
  stream(.53, .96, -.16, width * .51, 1.05, .35, .19);
  stream(.89, 1.04, -PI / 2 + .06, height * .8, 1.25, 4, .14);
  stream(.99, .94, -PI / 2 - .08, height * .61, .74, 6, .21);
}

export function BloodMist() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let elapsed = 0;
    let last = 0;

    const tick = (now: number) => {
      if (now - last >= 1000 / 24) {
        elapsed += Math.min(now - last, 100) / 1000;
        last = now;
        paint(ctx, canvas.width, canvas.height, elapsed);
      }
      frame = requestAnimationFrame(tick);
    };

    function resume() {
      cancelAnimationFrame(frame);
      if (!reduced.matches && !document.hidden) frame = requestAnimationFrame(tick);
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
