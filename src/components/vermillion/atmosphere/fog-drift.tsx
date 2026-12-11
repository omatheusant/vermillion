import { cn } from "@/lib/utils";

/**
 * Névoa lenta: duas camadas de gradiente borrado que derivam em
 * sentidos opostos (só transform — roda no compositor). Sob
 * `prefers-reduced-motion` a regra global congela a animação e a névoa
 * fica parada, ainda visível.
 */
export function FogDrift({ className, tone = "crimson" }: { className?: string; tone?: "crimson" | "ivory" }) {
  const color = tone === "crimson" ? "var(--accent-crimson-deep)" : "var(--ink-muted)";
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div
        className="animate-fog-a absolute -inset-x-1/2 bottom-[-10%] h-[60%] opacity-60"
        style={{
          background: `radial-gradient(ellipse 35% 45% at 30% 60%, color-mix(in oklab, ${color} 45%, transparent), transparent 70%), radial-gradient(ellipse 30% 40% at 75% 70%, color-mix(in oklab, ${color} 35%, transparent), transparent 70%)`,
          filter: "blur(24px)",
        }}
      />
      <div
        className="animate-fog-b absolute -inset-x-1/2 bottom-[-5%] h-[45%] opacity-50"
        style={{
          background: `radial-gradient(ellipse 40% 50% at 55% 70%, color-mix(in oklab, ${color} 40%, transparent), transparent 70%)`,
          filter: "blur(32px)",
        }}
      />
    </div>
  );
}
