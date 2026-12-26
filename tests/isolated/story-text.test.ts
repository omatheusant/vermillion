import { expect, it } from "vitest";
import { storyHtml, storyPrefix } from "../../src/components/vermillion/story-text";

it("mantém quebras, espaços e marcação literal de fichas antigas", () => {
  expect(storyHtml("A  & B\n\n<strong>texto</strong>")).toBe("<p>A  &amp; B</p><p></p><p>&lt;strong&gt;texto&lt;/strong&gt;</p>");
});

it("mantém apenas os estilos do editor na leitura da ficha", () => {
  const html = '<blockquote><p><strong>Nome</strong><br><em>voz</em> <u>marca</u> <s>segredo</s></p></blockquote><ol start="2"><li><p>Londres</p></li></ol>';
  expect(storyHtml(storyPrefix + html)).toBe(html);
});

it("descarta atributos, scripts, imagens e endereços externos", () => {
  const html = '<p onclick="x"><img src="https://example.org"><a href="javascript:x">texto</a></p><script>alert(1)</script>&lt;svg&gt;';
  expect(storyHtml(storyPrefix + html)).toBe("<p>texto</p>alert(1)&lt;svg&gt;");
});
