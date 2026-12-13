/**
 * Trilha de dano com superficial/agravado separados — nunca um
 * contador único (docs/DATA_MODEL.md §2, exigência do documento mestre).
 */
export function TrackMeter({
  showDamage = false,
  label,
  max,
  superficial,
  aggravated,
}: {
  showDamage?: boolean;
  label: string;
  max: number;
  superficial: number;
  aggravated: number;
}) {
  const boxes = Array.from({ length: Math.max(max, 1) }, (_, i) => {
    const position = i + 1;
    if (position <= aggravated) return "aggravated";
    if (position <= aggravated + superficial) return "superficial";
    return "empty";
  });

  return (
    <div data-track>
      <div className="flex items-center justify-between text-xs text-ink-muted">
        <span>{label}</span>
        <span>{max}</span>
      </div>
      <div
        role="img"
        aria-label={`${label}: ${superficial} de dano superficial, ${aggravated} de dano agravado, máximo ${max}`}
        className="mt-1 flex flex-wrap gap-1"
      >
        {boxes.map((state, i) => (
          <span
            key={i}
            data-damage={state}
            className={`size-3.5 rounded-xs border ${
              state === "aggravated"
                ? "border-accent-crimson-bright bg-accent-crimson-bright"
                : state === "superficial"
                  ? "border-ornament-gold bg-ornament-gold/50"
                  : "border-border bg-transparent"
            }`}
          />
        ))}
      </div>
      {showDamage && (
        <p className="damage-caption">
          Superficial · {superficial} &nbsp; Agravado · {aggravated}
        </p>
      )}
    </div>
  );
}
