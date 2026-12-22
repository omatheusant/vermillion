import { fieldInputClassName } from "@/components/vermillion/form-field";

export function localMinute(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function postInstant(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && localMinute(date) === value ? date.toISOString() : undefined;
}

export function PostDateField({ value, onChange, optional = false }: {
  value: string; onChange: (value: string) => void; optional?: boolean;
}) {
  return (
    <label className="block text-sm">
      Data e hora local {optional && "(opcional)"}
      <input type="datetime-local" required={!optional} value={value} min="0001-01-01T00:00" max="9999-12-31T23:59"
        onChange={event => onChange(event.target.value)}
        className={fieldInputClassName + " mt-1.5 [color-scheme:dark]"} />
      <span className="mt-1 block text-xs text-ink-muted">
        {optional && "Em branco, usa o horário atual. "}A data define a ordem no feed. Mesmo com data futura, o post fica visível imediatamente.
      </span>
    </label>
  );
}
