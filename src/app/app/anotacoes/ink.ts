// Only the diary's formatting vocabulary is persisted. No user HTML is injected.
const prefix = "VM-DIARY:1:";
type Mark = string | [string, Mark[]];
const tags = new Set([
  "div",
  "p",
  "br",
  "b",
  "i",
  "u",
  "strong",
  "em",
  "ul",
  "ol",
  "li",
  "blockquote",
  "hr",
  "h3",
]);
const photo = /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/;
function encode(node: Node): Mark {
  if (!(node instanceof HTMLElement)) return node.textContent ?? "";
  const tag = node.localName;
  if (tag === "img" && photo.test(node.getAttribute("src") ?? "")) return ["img", [node.getAttribute("src")!]];
  if (node.dataset.turn) return ["turn", []];
  const children = Array.from(node.childNodes, encode);
  return [tags.has(tag) ? tag : "span", children];
}
function decode(mark: Mark): Node {
  if (typeof mark === "string") return document.createTextNode(mark);
  const [tag, children] = mark;
  if (tag === "img" && typeof children[0] === "string" && photo.test(children[0])) {
    const img = new Image();
    img.src = children[0];
    img.alt = "Imagem do diário";
    return img;
  }
  if (tag === "turn") return pageBreak();
  const el = document.createElement(tags.has(tag) ? tag : "span");
  el.append(...children.map(decode));
  return el;
}
export function pageBreak() {
  const divider = document.createElement("div");
  divider.dataset.turn = "true";
  divider.contentEditable = "false";
  return divider;
}
export function write(root: HTMLElement) {
  return prefix + JSON.stringify(Array.from(root.childNodes, encode));
}
export function read(root: HTMLElement, body: string, legacy: HTMLElement) {
  if (body.startsWith(prefix)) {
    try {
      const marks: Mark[] = JSON.parse(body.slice(prefix.length));
      root.replaceChildren(...marks.map(decode));
      return;
    } catch {}
  }
  if (legacy.firstElementChild)
    root.replaceChildren(...Array.from(legacy.firstElementChild.childNodes, (node) => node.cloneNode(true)));
  else root.textContent = body;
}
export function searchText(body: string) {
  if (!body.startsWith(prefix)) return body;
  const text = (m: Mark): string => (typeof m === "string" ? m : m[0] === "img" ? "" : m[1].map(text).join(""));
  try {
    return JSON.parse(body.slice(prefix.length)).map(text).join(" ");
  } catch {
    return body;
  }
}
export async function illustration(file: File) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 12 * 1024 * 1024)
    throw Error();
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    let scale = Math.min(1, 580 / Math.max(image.width, image.height));
    for (let attempt = 0; attempt < 5; attempt++) {
      canvas.width = image.width * scale;
      canvas.height = image.height * scale;
      canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/webp", 0.78);
      if (data.length <= 36000) return data;
      scale *= 0.75;
    }
    throw Error();
  } finally {
    image.close();
  }
}
let context: AudioContext | undefined;
let last = 0;
export function sound(turn = false) {
  try {
    const prefs = JSON.parse(localStorage.getItem("vermillion:ambient") || "{}");
    if (prefs.muted || prefs.clicks === false || prefs.volume === 0 || (!turn && performance.now() - last < 65))
      return;
    last = performance.now();
    const ctx = (context ??= new AudioContext());
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    const length = turn ? 0.54 : 0.065;
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * length, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++)
      samples[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / samples.length);
    source.buffer = buffer;
    filter.type = "bandpass";
    filter.frequency.value = turn ? 900 : 3100 + Math.random() * 1100;
    filter.frequency.exponentialRampToValueAtTime(turn ? 3000 : 1800, ctx.currentTime + length);
    gain.gain.value = (prefs.volume ?? 0.35) * (turn ? 0.42 : 0.075);
    if (turn) {
      const now = ctx.currentTime;
      const peak = gain.gain.value;
      gain.gain.setValueAtTime(peak, now);
      gain.gain.linearRampToValueAtTime(peak * 0.23, now + 0.21);
      gain.gain.linearRampToValueAtTime(peak, now + 0.38);
      filter.frequency.exponentialRampToValueAtTime(2400, now + 0.16);
      filter.frequency.exponentialRampToValueAtTime(620, now + 0.4);
    }
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
  } catch {
    /* Efeitos opcionais não bloqueiam a edição. */
  }
}
