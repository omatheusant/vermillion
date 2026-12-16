import type { CSSProperties } from "react";
import "./court-status.css";

export const ranks = [
  ["Proscrito", "Sua permanência no domínio está em julgamento."],
  ["Infame", "Considerado uma ameaça à estabilidade do domínio."],
  ["Desacreditado", "Sua presença se torna inconveniente."],
  ["Suspeito", "Sua conduta desperta desconfiança."],
  ["Malvisto", "Seu nome começa a circular em conversas desagradáveis."],
  ["Neutro", "Não possui méritos ou deméritos relevantes perante a Corte."],
  ["Bem-visto", "Começa a conquistar a confiança da Corte."],
  ["Respeitado", "Alguém cuja palavra possui peso."],
  ["Prestigiado", "Reconhecido pelas figuras de poder."],
  ["Ilustre", "Digno de ocupar posições de autoridade."],
  ["Venerado", "Um dos pilares do domínio."],
] as const;

export function points(score: number) {
  return score > 0 ? "+" + score : String(score).replace("-", "−");
}

export function CourtStatus({ score }: { score: number | null }) {
  const rank = score == null ? null : ranks[score + 5];
  return (
    <section
      aria-label="Status perante a Corte"
      className="court-status silver-frame"
      data-tone={Math.sign(score ?? 0)}
      style={{ "--strength": Math.abs(score ?? 0) / 5 } as CSSProperties}
    >
      <h2>Status</h2>
      {rank && score !== null ? (
        <>
          <strong>{points(score)} · {rank[0]}</strong>
          <p>{rank[1]}</p>
          <div className="court-track" aria-hidden>
            {ranks.map(([name], i) => (
              <span key={name} data-current={i - 5 === score || undefined}>{points(i - 5)}</span>
            ))}
          </div>
        </>
      ) : <p>Status indisponível no momento.</p>}
    </section>
  );
}
