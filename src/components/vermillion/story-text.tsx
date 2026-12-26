import { Parser } from "htmlparser2";

export const storyPrefix = "VM-STORY:1:";
const tags = new Set(["p", "br", "strong", "em", "s", "u", "ul", "ol", "li", "blockquote"]);

function escapeText(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

// Both the editor and the reader accept only our formatting vocabulary.
// Existing plain text stays literal, even if it contains HTML.
export function storyHtml(value: string) {
  if (!value.startsWith(storyPrefix)) {
    return value.split(/\r?\n/).map(line => "<p>" + escapeText(line) + "</p>").join("");
  }
  let html = "";
  const parser = new Parser({
    onopentag(name, attrs) {
      if (!tags.has(name)) return;
      const start = name === "ol" && /^\d{1,6}$/.test(attrs.start ?? "") ? ' start="' + attrs.start + '"' : "";
      html += "<" + name + start + ">";
    },
    ontext(text) { html += escapeText(text); },
    onclosetag(name) {
      if (tags.has(name) && name !== "br") html += "</" + name + ">";
    },
  });
  parser.end(value.slice(storyPrefix.length));
  return html;
}

export function StoryText({ value, dropCap }: { value: string; dropCap?: boolean }) {
  const style = "story-prose" + (dropCap ? " story-initial" : "");
  if (!value.startsWith(storyPrefix)) return <div className={style + (dropCap ? " drop-cap-lore" : "")}>{value}</div>;
  return <div className={style} dangerouslySetInnerHTML={{ __html: storyHtml(value) }} />;
}
