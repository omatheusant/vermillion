import entries from "@/domain/v5/guide.json";

type Entry = {
  page: number;
  description: string;
  hunt?: string;
  term?: string;
  cost?: string;
  roll?: string;
  previous?: string;
};

export function guideEntry(id: string): Entry | undefined {
  return Object.hasOwn(entries, id) ? entries[id as keyof typeof entries] : undefined;
}

export function GuideLink({ page, title, volume = "disciplina-predador-e-poderes" }: {
  page: number;
  title?: string;
  volume?: "disciplina-predador-e-poderes" | "vantagens-e-defeitos";
}) {
  return (
    <a href={"/app/acervo/" + volume + "?pagina=" + page}
      target="_blank" rel="noopener noreferrer"
      className="inline-block py-1 text-sm text-foreground underline decoration-border underline-offset-4 hover:decoration-current">
      {title ?? "Ler no Acervo"} · p. {page}
      <span aria-hidden="true"> ↗</span><span className="sr-only"> (abre em nova aba)</span>
    </a>
  );
}

export function GuideReference({ id }: { id: string }) {
  const entry = guideEntry(id);
  if (!entry) return null;
  return (
    <div className="space-y-1 text-sm leading-relaxed text-ink-muted">
      {entry.term && <p>No guia, procure por <em>{entry.term}</em>.</p>}
      <p>{entry.description}</p>
      {entry.hunt && <p><strong>Teste de caça</strong> · {entry.hunt}</p>}
      {entry.cost && <p><strong>Custo</strong> · {entry.cost}</p>}
      {entry.roll && <p><strong>Na mesa</strong> · {entry.roll}</p>}
      <GuideLink page={entry.page} />
    </div>
  );
}
