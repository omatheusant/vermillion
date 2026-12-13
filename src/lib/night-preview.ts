import "server-only";
import type { Whisper, Thread, Letter } from "./night";

// Prévia local, nunca enviada às ações de escrita ou ao Supabase.
const enabled = process.env.NODE_ENV === "development" && process.env.VERMILLION_PREVIEW !== "off";

export function withWhisperPreview(rows: Whisper[] | null): Whisper[] | null {
  if (!enabled || !rows || rows.length >= 3) return rows;
  const samples: [Whisper["category"], string, string][] = [
    [
      "Rumor",
      "Sussurros em Camden",
      "Comentários sobre movimentações incomuns percorrem os estabelecimentos noturnos de Camden. Nenhuma informação foi oficialmente confirmada.",
    ],
    [
      "Acontecimento",
      "Uma noite de encontros",
      "Alguns rostos conhecidos voltaram a circular pelas noites londrinas, reacendendo antigas curiosidades e conversas reservadas.",
    ],
    [
      "Fofoca",
      "Conversas à meia-luz",
      "Certas aproximações inesperadas entre Membros têm alimentado comentários discretos nos círculos sociais da cidade.",
    ],
  ];
  return rows.concat(
    samples
      .map(([category, title, summary], i) => ({
        id: "demo-" + i,
        category,
        title,
        summary,
        body: "Exemplo visual sem vínculo com a história oficial da crônica.",
        pinned: false,
        published_at: null,
        status: "published",
        demo: true,
      }))
      .filter((w) => !rows.some((r) => r.title === w.title))
      .slice(0, 3 - rows.length),
  );
}

export function mailPreview(count: number) {
  if (!enabled || count >= 3) return [];
  const samples: [string, string, boolean, string][] = [
    [
      "Evelyn Vale",
      "NPC",
      false,
      "A biblioteca estará aberta depois da meia-noite. Procure o livro com a fita de veludo.",
    ],
    [
      "Gabriel West",
      "Personagem",
      true,
      "Encontrei a carta. Podemos conversar em Camden antes do amanhecer?",
    ],
    [
      "Narração",
      "Narração",
      false,
      "A próxima cena começa às 22h. Confirme sua disponibilidade antes da sessão.",
    ],
  ];
  return samples.slice(0, 3 - count).map(([name, identity, mine, body], i) => {
    const sent_at = new Date(Date.now() - (i + 1) * 3600000).toISOString();
    const row: Thread = {
      id: "demo-" + i,
      name,
      identity,
      mode: identity === "Narração" ? "OOC" : "IC",
      preview: body,
      sent_at,
      archived: false,
      unread: 0,
      path: null,
      player: null,
      demo: true,
    };
    const letters: Letter[] = [{ seq: 1, body, mine, sent_at }];
    return { row, letters };
  });
}
