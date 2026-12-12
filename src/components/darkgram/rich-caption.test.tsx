import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RichCaption } from "./rich-caption";

const html = (text: string) => renderToStaticMarkup(<RichCaption text={text} />);

describe("RichCaption", () => {
  it("transforma @menção e #tag em links", () => {
    const out = html("Noite com @bertolt.bane em #Londres");
    expect(out).toContain('href="/app/darkgram/u/bertolt.bane"');
    expect(out).toContain('href="/app/darkgram/tag/londres"');
  });

  it("não trata e-mail como menção", () => {
    expect(html("escreva para a@b.com")).not.toContain("<a");
  });

  it("deixa o ponto final fora do link", () => {
    const out = html("Até amanhã, @melissa.");
    expect(out).toContain('href="/app/darkgram/u/melissa"');
    expect(out).toMatch(/@melissa<\/a>\.$/);
  });

  it("aceita acentos nas tags", () => {
    expect(html("#Ação")).toContain(`href="/app/darkgram/tag/${encodeURIComponent("ação")}"`);
  });

  it("mantém o texto sem marcações intacto", () => {
    expect(html("só texto")).toBe("só texto");
  });
});
