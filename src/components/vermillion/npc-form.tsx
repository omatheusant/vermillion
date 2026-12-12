"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowLeftRight, ArrowUp, Eye, ImagePlus, Lock, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";
import { saveNpcAction, type NpcActionState } from "@/lib/npc-actions";
import { NPC_GROUPS, NPC_GROUP_ORDER, type NpcGroup, type NpcSection } from "@/lib/npc-groups";
import { cn } from "@/lib/utils";

export interface NpcFormValues {
  id: string | null;
  name: string;
  role: string;
  group: NpcGroup;
  clanId: string;
  domain: string;
  quote: string;
  status: "draft" | "published";
  sortOrder: number;
  publicSections: NpcSection[];
  privateSections: NpcSection[];
  portrait: { path: string; url: string } | null;
  vampirePortrait: { path: string; url: string } | null;
  gallery: { path: string; url: string }[];
}

type Visibility = "public" | "private";
interface DraftSection {
  key: string;
  title: string;
  body: string;
  visibility: Visibility;
}

const VISIBILITY = {
  public: {
    label: "Público",
    hint: "Aparece no Códice para todos.",
    icon: Eye,
    accent: "border-l-ornament-gold/70",
    chip: "border-ornament-gold/50 text-ornament-gold",
  },
  private: {
    label: "Só narradores",
    hint: "Nunca sai do Conselho.",
    icon: Lock,
    accent: "border-l-accent-crimson-bright/70",
    chip: "border-accent-crimson-bright/50 text-accent-crimson-bright",
  },
} as const;

let keySeed = 0;
const newKey = () => `s${++keySeed}`;

const initialState: NpcActionState = {};

export function NpcForm({ initial, clans }: { initial: NpcFormValues; clans: { id: string; name: string }[] }) {
  const router = useRouter();
  const formId = useId();
  const [state, formAction] = useActionState(saveNpcAction, initialState);
  const [isPending, startTransition] = useTransition();

  const [sections, setSections] = useState<DraftSection[]>(() => [
    ...initial.publicSections.map((s) => ({ ...s, key: newKey(), visibility: "public" as const })),
    ...initial.privateSections.map((s) => ({ ...s, key: newKey(), visibility: "private" as const })),
  ]);
  const [status, setStatus] = useState(initial.status);
  const [portrait, setPortrait] = useState<PortraitSlot>(() =>
    initial.portrait ? { kind: "existing", ...initial.portrait } : null,
  );
  const [vampire, setVampire] = useState<PortraitSlot>(() =>
    initial.vampirePortrait ? { kind: "existing", ...initial.vampirePortrait } : null,
  );
  const [keptGallery, setKeptGallery] = useState(initial.gallery);
  const [newGallery, setNewGallery] = useState<File[]>([]);
  const galleryInput = useRef<HTMLInputElement>(null);

  const galleryPreviews = useMemo(() => newGallery.map((f) => URL.createObjectURL(f)), [newGallery]);
  useEffect(() => () => galleryPreviews.forEach((u) => URL.revokeObjectURL(u)), [galleryPreviews]);

  useEffect(() => {
    if (state.success && state.id) router.push(`/app/conselho/npcs/${state.id}`);
  }, [state, router]);

  const publicCount = sections.filter((s) => s.visibility === "public").length;
  const privateCount = sections.length - publicCount;

  function update(key: string, patch: Partial<DraftSection>) {
    setSections((list) => list.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  }
  function move(index: number, delta: number) {
    setSections((list) => {
      const next = [...list];
      const target = index + delta;
      if (target < 0 || target >= next.length) return list;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }
  function addSection(visibility: Visibility) {
    setSections((list) => [...list, { key: newKey(), title: "", body: "", visibility }]);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    data.delete("portrait");
    data.delete("vampirePortrait");
    data.delete("gallery");
    if (portrait?.kind === "new") data.set("portrait", portrait.file);
    if (vampire?.kind === "new") data.set("vampirePortrait", vampire.file);
    data.set("portraitKeep", portrait?.kind === "existing" ? portrait.path : "");
    data.set("vampireKeep", vampire?.kind === "existing" ? vampire.path : "");
    newGallery.forEach((file) => data.append("gallery", file));
    data.set("status", status);
    data.set("keptGallery", JSON.stringify(keptGallery.map((g) => g.path)));
    // Seções sugeridas que ficaram sem texto não são salvas.
    const filled = sections.filter((s) => s.body.trim() !== "");
    data.set("sections", JSON.stringify(filled.map(({ title, body, visibility }) => ({ title, body, visibility }))));
    startTransition(() => formAction(data));
  }

  const busy = isPending || (state.success ?? false);

  return (
    <form onSubmit={handleSubmit} className="pb-28" noValidate>
      {initial.id ? <input type="hidden" name="npcId" value={initial.id} /> : null}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-8">
          {/* Identidade — sempre pública */}
          <fieldset className="rounded-sm border border-border/70 border-l-2 border-l-ornament-gold/70 bg-card/85 p-5 backdrop-blur-sm md:p-6">
            <legend className="sr-only">Identidade</legend>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl text-foreground">Identidade</h2>
              <VisibilityChip visibility="public" />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <FormField label="Nome" htmlFor={`${formId}-name`}>
                  <input id={`${formId}-name`} name="name" required defaultValue={initial.name} className={fieldInputClassName} />
                </FormField>
              </div>
              <div className="md:col-span-2">
                <FormField label="Cargo ou ocupação" htmlFor={`${formId}-role`}>
                  <input
                    id={`${formId}-role`}
                    name="role"
                    defaultValue={initial.role}
                    placeholder="Ex.: Xerife da Camarilla"
                    className={fieldInputClassName}
                  />
                </FormField>
              </div>
              <FormField label="Grupo no Códice" htmlFor={`${formId}-group`}>
                <select id={`${formId}-group`} name="group" defaultValue={initial.group} className={fieldInputClassName}>
                  {NPC_GROUP_ORDER.map((g) => (
                    <option key={g} value={g}>
                      {NPC_GROUPS[g].label}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Clã" htmlFor={`${formId}-clan`}>
                <select id={`${formId}-clan`} name="clanId" defaultValue={initial.clanId} className={fieldInputClassName}>
                  <option value="">Não informado / mortal</option>
                  {clans.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <div className="md:col-span-2">
                <FormField label="Domínio ou local" htmlFor={`${formId}-domain`}>
                  <input
                    id={`${formId}-domain`}
                    name="domain"
                    defaultValue={initial.domain}
                    placeholder="Ex.: Westminster e West End, Londres"
                    className={fieldInputClassName}
                  />
                </FormField>
              </div>
              <div className="md:col-span-2">
                <FormField label="Citação" htmlFor={`${formId}-quote`}>
                  <textarea
                    id={`${formId}-quote`}
                    name="quote"
                    rows={2}
                    defaultValue={initial.quote}
                    placeholder="Uma fala marcante, sem aspas."
                    className={cn(fieldInputClassName, "resize-y font-display text-base italic")}
                  />
                </FormField>
              </div>
            </div>
          </fieldset>

          {/* Seções da ficha */}
          <section aria-labelledby={`${formId}-sections`}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id={`${formId}-sections`} className="font-display text-2xl text-foreground">
                  Ficha
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {publicCount} {publicCount === 1 ? "seção pública" : "seções públicas"} e {privateCount}{" "}
                  só dos narradores
                </p>
              </div>
            </div>

            <ol className="mt-5 space-y-4">
              {sections.map((section, index) => (
                <SectionEditor
                  key={section.key}
                  section={section}
                  index={index}
                  total={sections.length}
                  idPrefix={`${formId}-${section.key}`}
                  onChange={(patch) => update(section.key, patch)}
                  onMove={(delta) => move(index, delta)}
                  onRemove={() => setSections((list) => list.filter((s) => s.key !== section.key))}
                />
              ))}
            </ol>

            {sections.length === 0 ? (
              <p className="mt-5 rounded-sm border border-dashed border-border/70 px-6 py-10 text-center text-sm text-ink-muted">
                Nenhuma seção ainda. Comece pela Personalidade, que costuma ser pública.
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => addSection("public")}>
                <Plus className="size-3.5" /> Seção pública
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => addSection("private")}>
                <Lock className="size-3.5" /> Seção dos narradores
              </Button>
            </div>
          </section>
        </div>

        {/* Lateral: publicação e imagens */}
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <fieldset className="rounded-sm border border-border/70 bg-card/85 p-5 backdrop-blur-sm">
            <legend className="sr-only">Publicação</legend>
            <h2 className="font-display text-xl text-foreground">Publicação</h2>
            <div role="radiogroup" aria-label="Situação no Códice" className="mt-4 space-y-2">
              {(
                [
                  ["published", "Publicado", "Aparece no Códice com as seções públicas."],
                  ["draft", "Rascunho", "Só o Conselho vê, inclusive as seções públicas."],
                ] as const
              ).map(([value, label, hint]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={status === value}
                  onClick={() => setStatus(value)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-sm border px-3 py-2.5 text-left transition-colors",
                    status === value ? "border-ornament-gold/60 bg-ornament-gold/5" : "border-border hover:border-ornament-gold/40",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-1 size-3 shrink-0 rotate-45 border",
                      status === value ? "border-ornament-gold bg-ornament-gold" : "border-ink-muted/60",
                    )}
                  />
                  <span>
                    <span className="block text-sm text-foreground">{label}</span>
                    <span className="block text-xs text-ink-muted">{hint}</span>
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-4">
              <FormField label="Ordem na lista" htmlFor={`${formId}-order`}>
                <input
                  id={`${formId}-order`}
                  name="sortOrder"
                  type="number"
                  min={0}
                  max={9999}
                  defaultValue={initial.sortOrder}
                  className={fieldInputClassName}
                />
              </FormField>
            </div>
          </fieldset>

          <fieldset className="rounded-sm border border-border/70 bg-card/85 p-5 backdrop-blur-sm">
            <legend className="sr-only">Imagens</legend>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl text-foreground">Imagens</h2>
              <VisibilityChip visibility="public" compact />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <PortraitSlotEditor
                label="Retrato"
                hint="Aparece sempre."
                slot={portrait}
                onChange={setPortrait}
              />
              <PortraitSlotEditor
                label="Face vampírica"
                hint="Surge no hover."
                slot={vampire}
                onChange={setVampire}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-2 w-full"
              disabled={!portrait && !vampire}
              onClick={() => {
                setPortrait(vampire);
                setVampire(portrait);
              }}
            >
              <ArrowLeftRight className="size-3.5" /> Inverter as duas artes
            </Button>
            <p className="mt-2 text-xs text-ink-muted">
              O retrato é a versão humana. A face vampírica (sangue, presas) aparece ao passar o mouse.
            </p>

            <p className="mt-5 font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">Galeria</p>
            <ul className="mt-2 grid grid-cols-3 gap-2">
              {keptGallery.map((g) => (
                <Thumb
                  key={g.path}
                  url={g.url}
                  onRemove={() => setKeptGallery((list) => list.filter((x) => x.path !== g.path))}
                />
              ))}
              {galleryPreviews.map((url, i) => (
                <Thumb key={url} url={url} onRemove={() => setNewGallery((list) => list.filter((_, j) => j !== i))} />
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => galleryInput.current?.click()}
                  className="flex aspect-square w-full items-center justify-center rounded-sm border border-dashed border-border text-ink-muted transition-colors hover:border-ornament-gold/50 hover:text-foreground"
                  aria-label="Adicionar imagens à galeria"
                >
                  <Plus className="size-4" />
                </button>
              </li>
            </ul>
            <input
              ref={galleryInput}
              type="file"
              name="gallery"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              aria-label="Adicionar imagens à galeria"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                setNewGallery((list) => [...list, ...files]);
                e.target.value = "";
              }}
            />
            <p className="mt-2 text-xs text-ink-muted">JPEG, PNG ou WEBP, até 8MB cada.</p>
          </fieldset>
        </aside>
      </div>

      {/* Barra de ações fixa */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1320px] items-center justify-end gap-3 px-6 py-3 pr-40 sm:pr-48">
          {state.error ? (
            <p role="alert" className="mr-auto text-sm text-accent-crimson-bright">
              {state.error}
            </p>
          ) : null}
          <Button asChild variant="ghost" size="sm">
            <Link href={initial.id ? `/app/conselho/npcs/${initial.id}` : "/app/conselho/npcs"}>Cancelar</Link>
          </Button>
          <Button type="submit" size="sm" disabled={busy}>
            {busy ? "Salvando…" : initial.id ? "Salvar alterações" : "Cadastrar NPC"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function VisibilityChip({ visibility, compact = false }: { visibility: Visibility; compact?: boolean }) {
  const def = VISIBILITY[visibility];
  const Icon = def.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-badge text-[0.6rem] uppercase tracking-[0.1em]",
        def.chip,
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {compact ? def.label : `${def.label} · ${def.hint}`}
    </span>
  );
}

function SectionEditor({
  section,
  index,
  total,
  idPrefix,
  onChange,
  onMove,
  onRemove,
}: {
  section: DraftSection;
  index: number;
  total: number;
  idPrefix: string;
  onChange: (patch: Partial<DraftSection>) => void;
  onMove: (delta: number) => void;
  onRemove: () => void;
}) {
  const def = VISIBILITY[section.visibility];
  return (
    <li
      className={cn(
        "rounded-sm border border-border/70 border-l-2 bg-card/85 p-4 backdrop-blur-sm transition-colors md:p-5",
        def.accent,
        section.visibility === "private" && "bg-[color-mix(in_oklab,var(--accent-crimson-deep)_7%,var(--card))]",
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <div role="radiogroup" aria-label={`Visibilidade da seção ${index + 1}`} className="inline-flex rounded-sm border border-border p-0.5">
          {(Object.keys(VISIBILITY) as Visibility[]).map((v) => {
            const option = VISIBILITY[v];
            const Icon = option.icon;
            const active = section.visibility === v;
            return (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChange({ visibility: v })}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-xs transition-colors",
                  active ? (v === "public" ? "bg-ornament-gold/15 text-ornament-gold" : "bg-accent-crimson-deep/30 text-accent-crimson-bright") : "text-ink-muted hover:text-foreground",
                )}
              >
                <Icon className="size-3" aria-hidden="true" />
                {option.label}
              </button>
            );
          })}
        </div>
        <span className="hidden text-xs text-ink-muted sm:inline">{def.hint}</span>
        <div className="ml-auto flex items-center gap-1">
          <IconButton label="Mover para cima" disabled={index === 0} onClick={() => onMove(-1)}>
            <ArrowUp className="size-3.5" />
          </IconButton>
          <IconButton label="Mover para baixo" disabled={index === total - 1} onClick={() => onMove(1)}>
            <ArrowDown className="size-3.5" />
          </IconButton>
          <IconButton label="Remover seção" onClick={onRemove}>
            <X className="size-3.5" />
          </IconButton>
        </div>
      </div>
      <div className="mt-4 space-y-3">
        <FormField label="Título da seção" htmlFor={`${idPrefix}-title`}>
          <input
            id={`${idPrefix}-title`}
            value={section.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder="Ex.: Personalidade"
            className={fieldInputClassName}
          />
        </FormField>
        <FormField label="Texto" htmlFor={`${idPrefix}-body`}>
          <textarea
            id={`${idPrefix}-body`}
            value={section.body}
            onChange={(e) => onChange({ body: e.target.value })}
            rows={Math.min(16, Math.max(5, Math.ceil(section.body.length / 90)))}
            className={cn(fieldInputClassName, "resize-y leading-relaxed")}
          />
        </FormField>
        <p className="text-xs text-ink-muted/80">Aceita **negrito**, *itálico*, listas começando com - e citações começando com &gt;.</p>
      </div>
    </li>
  );
}

function IconButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex size-8 items-center justify-center rounded-sm text-ink-muted transition-colors hover:bg-surface-wine hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function Thumb({ url, onRemove }: { url: string; onRemove: () => void }) {
  return (
    <li className="group relative overflow-hidden rounded-sm border border-border/70">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" className="aspect-square w-full object-cover" />
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remover imagem"
        className="absolute top-1 right-1 inline-flex size-6 items-center justify-center rounded-sm bg-background/85 text-ink-muted opacity-100 transition-opacity hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
      >
        <X className="size-3" />
      </button>
    </li>
  );
}

type PortraitSlot =
  | { kind: "existing"; path: string; url: string }
  | { kind: "new"; file: File; url: string }
  | null;

function PortraitSlotEditor({
  label,
  hint,
  slot,
  onChange,
}: {
  label: string;
  hint: string;
  slot: PortraitSlot;
  onChange: (slot: PortraitSlot) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();

  return (
    <div>
      <p className="font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">{label}</p>
      <p className="text-[0.7rem] text-ink-muted/70">{hint}</p>
      <div className="mt-1.5 overflow-hidden rounded-sm border border-border/70 bg-surface-wine">
        {slot ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={slot.url} alt={label} className="aspect-[3/4] w-full object-cover object-[center_18%]" />
        ) : (
          <div className="flex aspect-[3/4] items-center justify-center px-2 text-center text-xs text-ink-muted">Vazio</div>
        )}
      </div>
      <input
        ref={input}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label={`Enviar ${label.toLowerCase()}`}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onChange({ kind: "new", file, url: URL.createObjectURL(file) });
          e.target.value = "";
        }}
      />
      <div className="mt-1.5 flex gap-1.5">
        <Button type="button" variant="outline" size="sm" className="flex-1 px-2" onClick={() => input.current?.click()}>
          <ImagePlus className="size-3.5" /> {slot ? "Trocar" : "Enviar"}
        </Button>
        {slot ? (
          <Button type="button" variant="outline" size="sm" aria-label={`Remover ${label.toLowerCase()}`} onClick={() => onChange(null)}>
            <Trash2 className="size-3.5" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}
