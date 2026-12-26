"use client";

import { useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Italic, Underline, Strikethrough, List, ListOrdered, Quote, RemoveFormatting, Undo2, Redo2, Maximize2, Minimize2 } from "lucide-react";
import { storyHtml, storyPrefix } from "./story-text";

const extensions = [StarterKit.configure({
  link: false, code: false, codeBlock: false, heading: false, horizontalRule: false, trailingNode: false,
})];

function Toolbar({ editor }: { editor: Editor }) {
  const active = useEditorState({ editor, selector: ({ editor: e }) => ({
    bold:e.isActive("bold"), italic:e.isActive("italic"), underline:e.isActive("underline"),
    strike:e.isActive("strike"), bulletList:e.isActive("bulletList"), orderedList:e.isActive("orderedList"),
    blockquote:e.isActive("blockquote"), undo:e.can().undo(), redo:e.can().redo(),
  }) });
  const tools = [
    [Bold, "Negrito (Ctrl+B)", active.bold, () => editor.chain().focus().toggleBold().run()],
    [Italic, "Itálico (Ctrl+I)", active.italic, () => editor.chain().focus().toggleItalic().run()],
    [Underline, "Sublinhado (Ctrl+U)", active.underline, () => editor.chain().focus().toggleUnderline().run()],
    [Strikethrough, "Tachado", active.strike, () => editor.chain().focus().toggleStrike().run()],
    [List, "Lista com marcadores", active.bulletList, () => editor.chain().focus().toggleBulletList().run()],
    [ListOrdered, "Lista numerada", active.orderedList, () => editor.chain().focus().toggleOrderedList().run()],
    [Quote, "Citação", active.blockquote, () => editor.chain().focus().toggleBlockquote().run()],
    [RemoveFormatting, "Limpar formatação", undefined, () => editor.chain().focus().unsetAllMarks().clearNodes().run()],
    [Undo2, "Desfazer", undefined, () => editor.chain().focus().undo().run(), !active.undo],
    [Redo2, "Refazer", undefined, () => editor.chain().focus().redo().run(), !active.redo],
  ] as const;
  return <div role="group" aria-label="Formatação" className="story-tools">
    {tools.map(([Icon, label, pressed, run, disabled]) =>
      <button key={label} type="button" title={label} aria-label={label} aria-pressed={pressed}
        disabled={disabled} onMouseDown={event => event.preventDefault()} onClick={run}>
        <Icon size={16} aria-hidden />
      </button>)}
  </div>;
}

function serialize(editor: Editor) {
  if (editor.isEmpty) return "";
  const { doc } = editor.state;
  if (doc.content.content.every(node => node.type.name === "paragraph" &&
    node.content.content.every(child => child.isText && !child.marks.length))) {
    const plain = doc.content.content.map(node => node.textContent).join("\n");
    if (!plain.trimStart().startsWith(storyPrefix)) return plain;
  }
  return storyPrefix + editor.getHTML();
}

export function StoryEditor({ label, prompt, value, change, limit }: {
  label: string; prompt: string; value: string; change: (value: string) => void; limit?: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [initial] = useState(() => storyHtml(value));
  const editor = useEditor({
    immediatelyRender: false, extensions, content: initial,
    parseOptions: { preserveWhitespace: "full" },
    editorProps: { attributes: {
      class: "story-prose", lang:"pt-BR", spellcheck:"true", role:"textbox",
      "aria-label": label, "aria-multiline":"true", "aria-placeholder": prompt,
    } },
    onUpdate: ({ editor }) => change(serialize(editor)),
  });
  const words = editor?.getText().match(/\S+/gu)?.length ?? 0;
  const over = limit && value.length > limit;
  const body = <>
    <div className="mb-2 flex items-center justify-between gap-2">
      <h3 className="font-display text-xl">{label}</h3>
      <button type="button" disabled={!editor} className="flex min-h-10 items-center gap-2 text-sm hover:underline"
        aria-label={(expanded ? "Recolher " : "Ampliar ") + label}
        onClick={() => {
          if (expanded) dialog.current?.close();
          else { setExpanded(true); dialog.current?.showModal(); editor?.commands.focus(); }
        }}>
        {expanded ? <><Minimize2 size={16} aria-hidden />Voltar</> : <><Maximize2 size={16} aria-hidden />Ampliar</>}
      </button>
    </div>
    <div className="story-box">
      {editor && <Toolbar editor={editor} />}
      <div className="story-scroll">
        {editor?.isEmpty && <span aria-hidden className="pointer-events-none absolute inset-x-4 top-3 text-base leading-7 text-ink-muted">{prompt}</span>}
        <EditorContent editor={editor} />
      </div>
    </div>
    <p className="mt-2 text-right text-xs text-ink-muted">
      {expanded && "Volte à ficha para salvar. · "}{words} {words === 1 ? "palavra" : "palavras"}
      {limit && <span className={over ? "text-accent-crimson-bright" : ""}> · {value.length}/{limit} incluindo formatação</span>}
    </p>
  </>;
  return <div className="min-w-0">
    {!expanded && body}
    <dialog ref={dialog} aria-label={label}
      className="writing-dialog m-auto h-[94dvh] max-h-[94dvh] w-[96vw] max-w-4xl border border-border bg-background text-foreground backdrop:bg-black/90"
      onClose={() => { setExpanded(false); editor?.commands.focus(); }}>
      <div className="mx-auto flex h-full max-w-[76ch] flex-col p-4 sm:p-7">{expanded && body}</div>
    </dialog>
  </div>;
}
