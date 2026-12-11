import type { ReactNode } from "react";

/**
 * Prévia aproximada de como o embed aparece no Discord. É a única
 * superfície do produto que imita outra marca de propósito (cores do
 * cliente do Discord), para a staff ver o resultado antes de enviar.
 * Markdown suportado: **negrito**, *itálico*, __sublinhado__,
 * ~~riscado~~, `código`, > citação, # título e listas com "- ".
 */
export function DiscordEmbedPreview({
  title,
  description,
  color,
  footer,
  buttonLabel,
}: {
  title: string;
  description: string;
  color: string;
  footer: string;
  buttonLabel: string;
}) {
  return (
    <div className="rounded-md bg-[#313338] p-4 font-sans text-[0.9rem] leading-[1.375rem] text-[#dbdee1]">
      <div className="flex gap-3">
        <div
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#7a1020] font-display text-lg text-[#f2e6d0]"
        >
          V
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5">
            <span className="font-medium text-[#f2f3f5]">Vermillion</span>
            <span className="rounded-[3px] bg-[#5865f2] px-1 text-[0.625rem] font-semibold leading-4 text-white">
              APP
            </span>
            <span className="text-xs text-[#949ba4]">hoje</span>
          </p>

          <div
            className="mt-1 max-w-[516px] rounded-[4px] border-l-4 bg-[#2b2d31] px-4 py-3"
            style={{ borderLeftColor: color }}
          >
            {title.trim() ? <p className="font-semibold text-[#f2f3f5]">{renderInline(title)}</p> : null}
            {description.trim() ? (
              <div className={title.trim() ? "mt-2 space-y-0.5 text-[0.875rem]" : "space-y-0.5 text-[0.875rem]"}>
                {renderBlocks(description)}
              </div>
            ) : null}
            {footer.trim() ? <p className="mt-2 text-xs text-[#b5bac1]">{footer}</p> : null}
            {!title.trim() && !description.trim() ? (
              <p className="text-xs text-[#949ba4]">Embed vazio — escreva um título ou uma descrição.</p>
            ) : null}
          </div>

          <div className="mt-2">
            <span className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-[#da373c] px-4 text-sm font-medium text-white">
              <span aria-hidden="true">🕯️</span>
              {buttonLabel.trim() || "Solicitar narração"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function renderBlocks(text: string): ReactNode[] {
  return text.split("\n").map((line, index) => {
    if (line.trim() === "") return <div key={index} className="h-[1.1rem]" />;

    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const size = heading[1].length === 1 ? "text-xl" : heading[1].length === 2 ? "text-lg" : "text-base";
      return (
        <p key={index} className={`${size} font-bold text-[#f2f3f5]`}>
          {renderInline(heading[2])}
        </p>
      );
    }

    const quote = line.match(/^>\s?(.*)$/);
    if (quote) {
      return (
        <p key={index} className="border-l-4 border-[#4e5058] pl-3">
          {renderInline(quote[1])}
        </p>
      );
    }

    const bullet = line.match(/^\s*[-*]\s+(.*)$/);
    if (bullet) {
      return (
        <p key={index} className="flex gap-2 pl-2">
          <span aria-hidden="true">•</span>
          <span>{renderInline(bullet[1])}</span>
        </p>
      );
    }

    return <p key={index}>{renderInline(line)}</p>;
  });
}

const INLINE = /(\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;

function renderInline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={index} className="font-bold">
          {renderInline(part.slice(2, -2))}
        </strong>
      );
    }
    if (part.startsWith("__") && part.endsWith("__") && part.length > 4) {
      return <u key={index}>{renderInline(part.slice(2, -2))}</u>;
    }
    if (part.startsWith("~~") && part.endsWith("~~") && part.length > 4) {
      return <s key={index}>{renderInline(part.slice(2, -2))}</s>;
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code key={index} className="rounded-[3px] bg-[#1e1f22] px-1 font-mono text-[0.8rem]">
          {part.slice(1, -1)}
        </code>
      );
    }
    if ((part.startsWith("*") && part.endsWith("*")) || (part.startsWith("_") && part.endsWith("_"))) {
      if (part.length > 2) return <em key={index}>{renderInline(part.slice(1, -1))}</em>;
    }
    return part;
  });
}
