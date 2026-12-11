import { useId } from "react";
import { cn } from "@/lib/utils";
import { seeded } from "@/components/vermillion/blood/prng";

const W = 1200;
const H = 60;

function buildEdge(seed: number) {
  const rand = seeded(seed);
  const pts: string[] = [`M0 ${H}`];
  let y = 26;
  for (let x = 0; x <= W; x += 6 + rand() * 10) {
    y = Math.min(48, Math.max(8, y + (rand() - 0.5) * 12));
    pts.push(`L${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  pts.push(`L${W} ${y.toFixed(1)} L${W} ${H} Z`);
  return pts.join(" ");
}

/**
 * Borda de papel rasgado (referência: faixas rasgadas do site de
 * Victoria D. Tzigani). Fica DENTRO da seção, colada à borda `side`, e
 * é pintada com a cor da seção vizinha — o vizinho parece rasgado por
 * cima desta seção. Uma fibra clara fina marca a beira do rasgo.
 */
export function TornEdge({
  fill = "var(--bg-obsidian)",
  seed = 3,
  side = "top",
  className,
}: {
  /** Cor da seção vizinha. */
  fill?: string;
  seed?: number;
  side?: "top" | "bottom";
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const d = buildEdge(seed);

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className={cn(
        "pointer-events-none absolute inset-x-0 z-10 h-8 w-full md:h-12",
        side === "top" ? "-top-px -scale-y-100" : "-bottom-px",
        className
      )}
    >
      <defs>
        <filter id={`fiber-${id}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} />
          <feDisplacementMap in="SourceGraphic" scale="3" />
        </filter>
      </defs>
      <g filter={`url(#fiber-${id})`}>
        <path d={d} fill="color-mix(in oklab, var(--ink-ivory) 75%, transparent)" transform="translate(0 -2.5)" />
        <path d={d} fill={fill} />
      </g>
    </svg>
  );
}
