function inline(line: string) {
  return line.split(/(\*\*[^*]+\*\*|_[^_]+_|\+\+[^+]+\+\+)/g).map((s, i) => {
    if (i % 2 === 0) return s;
    if (s.startsWith("**")) return <strong key={i}>{s.slice(2, -2)}</strong>;
    if (s.startsWith("++")) return <u key={i}>{s.slice(2, -2)}</u>;
    return <em key={i}>{s.slice(1, -1)}</em>;
  });
}
// Todo o conteúdo é texto escapado pelo React, sem HTML ou URLs executáveis.
export function Preview({ body }: { body: string }) {
  return (
    <article className="whitespace-pre-wrap leading-7 min-h-72">
      {body.split("\n").map((line, i) => {
        if (line === "---") return <hr key={i} className="my-4" />;
        if (line.startsWith("# "))
          return (
            <h3 key={i} className="text-xl my-3">
              {inline(line.slice(2))}
            </h3>
          );
        if (line.startsWith("- "))
          return (
            <ul key={i} className="list-disc pl-5">
              <li>{inline(line.slice(2))}</li>
            </ul>
          );
        if (line.startsWith("> "))
          return (
            <blockquote key={i} className="border-l pl-4">
              {inline(line.slice(2))}
            </blockquote>
          );
        return (
          <p key={i}>
            {inline(line) || null}
            {!line && <br />}
          </p>
        );
      })}
    </article>
  );
}
