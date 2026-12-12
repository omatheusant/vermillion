import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Legenda/comentário com @menções e #tags viram links — mesma regra do
 * banco (social_extract): o símbolo precisa vir no início ou depois de um
 * caractere que não seja letra/número, então "a@b.com" não vira menção.
 * Ponto final colado ("@fulano.") fica fora do link.
 */
const TOKEN = /(^|[^\p{L}\p{N}_.@#])([@#])([\p{L}\p{N}_.]{1,50})/gu;

export function RichCaption({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(TOKEN)) {
    const [, lead, symbol, rawValue] = match;
    const start = (match.index ?? 0) + lead.length;
    const value = rawValue.replace(/\.+$/, "");
    if (!value) continue;
    if (start > last) out.push(text.slice(last, start));
    const href = symbol === "@" ? `/app/darkgram/u/${value.toLowerCase()}` : `/app/darkgram/tag/${encodeURIComponent(value.toLowerCase())}`;
    out.push(
      <Link key={key++} href={href} className="text-ornament-gold hover:underline">
        {symbol}
        {value}
      </Link>,
    );
    last = start + 1 + value.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}
