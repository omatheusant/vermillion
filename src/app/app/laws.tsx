"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

const laws = [
  [
    "I. A Máscara",
    "Jamais exponha a natureza vampírica à humanidade. O segredo da existência dos Membros deve ser preservado.",
  ],
  [
    "II. O Domínio",
    "Cada Membro responde por seu território. Aqueles que nele ingressam devem respeitar sua autoridade.",
  ],
  [
    "III. A Progênie",
    "O Abraço exige a permissão do ancião competente. A criação não autorizada de outro vampiro constitui uma grave transgressão.",
  ],
  [
    "IV. A Responsabilidade",
    "Enquanto sua progênie não for emancipada, seu senhor responderá por suas ações e transgressões.",
  ],
  [
    "V. A Hospitalidade",
    "Ao ingressar em um domínio estrangeiro, apresente-se à autoridade local e obtenha seu reconhecimento.",
  ],
  [
    "VI. A Destruição",
    "A destruição de outro Membro exige autorização da autoridade competente. A convocação de uma Caçada de Sangue é prerrogativa do ancião legitimado.",
  ],
];

export function Laws() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [reduce, setReduce] = useState(true);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    if (paused || focus || hover || reduce) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % laws.length), 12000);
    return () => clearInterval(id);
  }, [paused, focus, hover, reduce]);
  return (
    <section
      className="inscription"
      aria-label="Leis da Noite"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(e) => setFocus(e.currentTarget.contains(e.relatedTarget))}
    >
      <h2>Leis da Noite</h2>
      <div className="tools justify-center">
        <button aria-label="Tradição anterior" onClick={() => setIndex((index + 5) % 6)}>
          <ChevronLeft />
        </button>
        <div className="law-lines narrative" aria-live={focus ? "polite" : "off"}>
          {laws.map(([name, body], i) => (
            <div key={name} aria-hidden={i !== index}>
              <h3>{name}</h3>
              <p>{body}</p>
            </div>
          ))}
        </div>
        <button aria-label="Próxima tradição" onClick={() => setIndex((index + 1) % 6)}>
          <ChevronRight />
        </button>
      </div>
      <div className="flex justify-center items-center">
        {laws.map(([name], i) => (
          <button key={name} onClick={() => setIndex(i)} aria-label={name} aria-current={i === index}>
            <span />
          </button>
        ))}
        {!reduce && (
          <button
            aria-label={paused ? "Retomar rotação" : "Pausar rotação"}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
        )}
      </div>
    </section>
  );
}
