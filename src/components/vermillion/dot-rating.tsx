import { cn } from "@/lib/utils";

/**
 * Bolinhas de leitura (●●●○○) — a linguagem visual da ficha de V5,
 * somente exibição. Para edição, ver `DotsInput`. O valor é lido por
 * leitores de tela como texto ("3 de 5"), nunca só pela forma.
 */
export function DotRating({
  value,
  max = 5,
  className,
  tone = "ivory",
}: {
  value: number;
  max?: number;
  className?: string;
  tone?: "ivory" | "crimson";
}) {
  return (
    <span role="img" aria-label={`${value} de ${max}`} className={cn("inline-flex shrink-0 items-center gap-1", className)}>
      {Array.from({ length: max }, (_, i) => (
        <span
          key={i}
          data-filled={i < value}
          aria-hidden="true"
          className={cn(
            "size-2.5 rounded-full border",
            i < value
              ? tone === "crimson"
                ? "border-accent-crimson-bright bg-accent-crimson-deep"
                : "border-ink-ivory/80 bg-ink-ivory/85"
              : "border-ornament-gold/35 bg-transparent"
          )}
        />
      ))}
    </span>
  );
}
