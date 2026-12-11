import { useId } from "react";
import { cn } from "@/lib/utils";
import { seeded } from "@/components/vermillion/blood/prng";

const W = 1200;
const H = 260;

interface Drop {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  angle: number;
}

/**
 * Respingo de sangue gerado por semente: em vez de uma faixa contínua,
 * algumas manchas (ilhas) coladas à borda, cada uma com escorridos, e
 * gotas que se espalham a partir delas — mais densas e maiores perto da
 * mancha, menores e alongadas (rastro de impacto) longe dela. O
 * contorno orgânico vem de `feDisplacementMap` sobre ruído.
 */
function buildSplatter(seed: number, clusters: number, drips: boolean) {
  const rand = seeded(seed);
  const bumps = Array.from({ length: clusters }, () => ({
    x: 40 + rand() * (W - 80),
    width: 40 + rand() * 140,
    height: 26 + rand() * 60,
  }));

  // Espessura com queda abrupta (não gaussiana) + ruído de alta frequência:
  // contorno serrilhado de líquido que bateu e espalhou, nunca um "morro".
  const thickness = (x: number) => {
    let t = 0;
    for (const b of bumps) {
      const d = Math.abs(x - b.x) / b.width;
      if (d < 1) t = Math.max(t, b.height * Math.pow(1 - d, 0.55));
    }
    return t;
  };

  const steps = 420;
  const segs: string[] = ["M0 0"];
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * W;
    const base = thickness(x);
    const t = base > 0 ? Math.max(2, base + (rand() - 0.5) * base * 0.7) : 0;
    segs.push(`L${x.toFixed(1)} ${t.toFixed(1)}`);
    if (drips && base > 40 && rand() > 0.93) {
      const len = 30 + rand() * 120;
      const wdt = 2.5 + rand() * 4;
      segs.push(`L${(x + wdt * 0.3).toFixed(1)} ${(t + len * 0.85).toFixed(1)}`);
      segs.push(`Q${(x + wdt).toFixed(1)} ${(t + len + wdt * 1.8).toFixed(1)} ${(x + wdt * 1.7).toFixed(1)} ${(t + len * 0.85).toFixed(1)}`);
      segs.push(`L${(x + wdt * 2).toFixed(1)} ${t.toFixed(1)}`);
    }
  }
  segs.push(`L${W} 0 Z`);

  // Spray: gotas irradiando de cada mancha, alongadas na direção do impacto.
  const drops: Drop[] = [];
  for (const b of bumps) {
    const n = 26 + Math.floor(rand() * 26);
    for (let i = 0; i < n; i++) {
      const dist = Math.pow(rand(), 1.4);
      const theta = (rand() * 0.9 + 0.05) * Math.PI;
      const reach = b.height * 0.6 + dist * (H * 0.95);
      const cx = b.x + Math.cos(theta) * reach * 1.6;
      const cy = Math.sin(theta) * reach;
      if (cy < 4) continue;
      const r = Math.max(0.7, (1 - dist) * (1.4 + rand() * 5.5));
      const stretch = dist > 0.35 ? 1.4 + rand() * 2.6 : 1 + rand() * 0.3;
      drops.push({ cx, cy, rx: r * stretch, ry: r, angle: (theta * 180) / Math.PI });
    }
  }
  return { path: segs.join(" "), drops };
}

export function BloodSplatter({
  edge = "top",
  seed = 7,
  clusters = 4,
  className,
  intensity = 1,
  tone = "blood",
}: {
  /** "blood" sobre fundo escuro; "ink" (obsidiana) sobre seções banhadas em carmesim. */
  tone?: "blood" | "ink";
  edge?: "top" | "bottom";
  seed?: number;
  /** Quantas manchas ao longo da borda. */
  clusters?: number;
  className?: string;
  /** 0–1: opacidade geral do respingo. */
  intensity?: number;
}) {
  const id = useId().replace(/:/g, "");
  const { path, drops } = buildSplatter(seed, clusters, edge === "top");

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className={cn(
        "pointer-events-none absolute inset-x-0 z-[1] h-32 w-full md:h-48",
        edge === "top" ? "top-0" : "bottom-0 -scale-y-100",
        className
      )}
      style={{ opacity: intensity }}
    >
      <defs>
        <filter id={`rough-${id}`} x="-5%" y="-20%" width="110%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09 0.12" numOctaves="4" seed={seed} />
          <feDisplacementMap in="SourceGraphic" scale="10" />
        </filter>
        <linearGradient id={`blood-${id}`} x1="0" y1="0" x2="0" y2="1">
          {tone === "blood" ? (
            <>
              <stop offset="0" stopColor="color-mix(in oklab, var(--accent-crimson-deep) 70%, black)" />
              <stop offset="0.45" stopColor="var(--accent-crimson-deep)" />
              <stop offset="1" stopColor="color-mix(in oklab, var(--accent-crimson-deep) 85%, var(--accent-crimson-bright))" />
            </>
          ) : (
            <>
              <stop offset="0" stopColor="var(--bg-obsidian)" />
              <stop offset="1" stopColor="color-mix(in oklab, var(--bg-obsidian) 88%, var(--accent-crimson-deep))" />
            </>
          )}
        </linearGradient>
      </defs>
      <g filter={`url(#rough-${id})`} fill={`url(#blood-${id})`}>
        <path d={path} />
        {drops.map((d, i) => (
          <ellipse
            key={i}
            cx={d.cx.toFixed(1)}
            cy={d.cy.toFixed(1)}
            rx={d.rx.toFixed(2)}
            ry={d.ry.toFixed(2)}
            transform={`rotate(${d.angle.toFixed(1)} ${d.cx.toFixed(1)} ${d.cy.toFixed(1)})`}
          />
        ))}
      </g>
    </svg>
  );
}
