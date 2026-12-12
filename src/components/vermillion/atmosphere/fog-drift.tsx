import { cn } from "@/lib/utils";

/**
 * Névoa lenta: duas camadas com máscara de ruído que derivam em
 * sentidos opostos (só transform — roda no compositor). Sob
 * `prefers-reduced-motion` a regra global congela a animação e a névoa
 * fica parada, ainda visível.
 */
export function FogDrift({ className, tone = "crimson" }: { className?: string; tone?: "crimson" | "ivory" }) {
  const color = tone === "crimson" ? "var(--accent-crimson-deep)" : "var(--ink-muted)";
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div
        className="animate-fog-a absolute -inset-x-[10%] bottom-0 h-[65%] opacity-35"
        style={{
          background: `radial-gradient(ellipse 40% 45% at 11% 52%, ${color}, transparent),
                       radial-gradient(ellipse 35% 36% at 90% 63%, ${color}, transparent)`,
          mask: "url(/fog.svg) center / 100% 100% no-repeat",
        }}
      />
      <div
        className="animate-fog-b absolute -inset-x-[10%] bottom-0 h-[40%] opacity-25"
        style={{
          background: `radial-gradient(ellipse 36% 32% at 23% 64%, ${color}, transparent),
                       radial-gradient(ellipse 42% 44% at 82% 49%, ${color}, transparent)`,
          mask: "url(/fog.svg) center / 145% 100% no-repeat",
        }}
      />
    </div>
  );
}
