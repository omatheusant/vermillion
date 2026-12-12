"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { ImagePlus, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";
import { saveLocationAction, type LocationActionState } from "@/lib/location-actions";
import {
  LOCATION_CATEGORIES,
  LOCATION_CATEGORY_ORDER,
  LOCATION_FACT_LABELS,
  MAX_LOCATION_SUMMARY,
  type LocationCategory,
  type LocationFact,
} from "@/lib/location-categories";
import { cn } from "@/lib/utils";

export interface LocationFormValues {
  id: string | null;
  name: string;
  typeLabel: string;
  category: LocationCategory;
  area: string;
  summary: string;
  quote: string;
  facts: LocationFact[];
  status: "draft" | "published";
  sortOrder: number;
  cover: { path: string; url: string } | null;
  gallery: { path: string; url: string }[];
}

type Slot = { kind: "existing"; path: string; url: string } | { kind: "new"; file: File; url: string } | null;
type DraftFact = LocationFact & { key: string };

let keySeed = 0;
const newKey = () => `f${++keySeed}`;
const initialState: LocationActionState = {};

/** Cadastro de local do Conselho. Tudo aqui aparece no Códice: nada de spoilers. */
export function LocationForm({ initial, areas }: { initial: LocationFormValues; areas: string[] }) {
  const router = useRouter();
  const formId = useId();
  const [state, formAction] = useActionState(saveLocationAction, initialState);
  const [isPending, startTransition] = useTransition();

  const [category, setCategory] = useState(initial.category);
  const [summary, setSummary] = useState(initial.summary);
  const [facts, setFacts] = useState<DraftFact[]>(() => initial.facts.map((f) => ({ ...f, key: newKey() })));
  const [status, setStatus] = useState(initial.status);
  const [cover, setCover] = useState<Slot>(() => (initial.cover ? { kind: "existing", ...initial.cover } : null));
  const [keptGallery, setKeptGallery] = useState(initial.gallery);
  const [newGallery, setNewGallery] = useState<File[]>([]);
  const galleryInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);

  const galleryPreviews = useMemo(() => newGallery.map((f) => URL.createObjectURL(f)), [newGallery]);
  useEffect(() => () => galleryPreviews.forEach((u) => URL.revokeObjectURL(u)), [galleryPreviews]);

  useEffect(() => {
    if (state.success && state.id) router.push(`/app/conselho/locais/${state.id}`);
  }, [state, router]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    data.delete("cover");
    data.delete("gallery");
    if (cover?.kind === "new") data.set("cover", cover.file);
    data.set("coverKeep", cover?.kind === "existing" ? cover.path : "");
    newGallery.forEach((file) => data.append("gallery", file));
    data.set("keptGallery", JSON.stringify(keptGallery.map((g) => g.path)));
    data.set("status", status);
    data.set("category", category);
    // Linhas da ficha sem valor não são salvas.
    data.set(
      "facts",
      JSON.stringify(facts.filter((f) => f.label.trim() && f.value.trim()).map(({ label, value }) => ({ label, value }))),
    );
    startTransition(() => formAction(data));
  }

  const busy = isPending || (state.success ?? false);

  return (
    <form onSubmit={handleSubmit} className="pb-28" noValidate>
      {initial.id ? <input type="hidden" name="locationId" value={initial.id} /> : null}
      <datalist id={`${formId}-areas`}>
        {areas.map((a) => (
          <option key={a} value={a} />
        ))}
      </datalist>
      <datalist id={`${formId}-labels`}>
        {LOCATION_FACT_LABELS.map((l) => (
          <option key={l} value={l} />
        ))}
      </datalist>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-8">
          <fieldset className="rounded-sm border border-border/70 bg-card/85 p-5 backdrop-blur-sm md:p-6">
            <legend className="sr-only">Identidade</legend>
            <div className="mb-5">
              <h2 className="font-display text-2xl text-foreground">Identidade</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Tudo aqui aparece no Códice para os jogadores. Bastidores e segredos ficam no site dos narradores.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <FormField label="Nome" htmlFor={`${formId}-name`}>
                  <input id={`${formId}-name`} name="name" required defaultValue={initial.name} className={fieldInputClassName} />
                </FormField>
              </div>
              <div className="md:col-span-2">
                <FormField label="Tipo" htmlFor={`${formId}-type`}>
                  <input
                    id={`${formId}-type`}
                    name="typeLabel"
                    defaultValue={initial.typeLabel}
                    placeholder="Ex.: Cafeteria, Pub underground, Conjunto habitacional"
                    className={fieldInputClassName}
                  />
                </FormField>
              </div>
              <FormField label="Sub-aba no Códice" htmlFor={`${formId}-category`}>
                <select
                  id={`${formId}-category`}
                  value={category}
                  onChange={(e) => setCategory(e.target.value as LocationCategory)}
                  className={fieldInputClassName}
                >
                  {LOCATION_CATEGORY_ORDER.map((c) => (
                    <option key={c} value={c}>
                      {LOCATION_CATEGORIES[c].label}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Região" htmlFor={`${formId}-area`}>
                <input
                  id={`${formId}-area`}
                  name="area"
                  list={`${formId}-areas`}
                  defaultValue={initial.area}
                  placeholder={category === "residenciais" ? "Ex.: Camden e North London" : "Opcional"}
                  className={fieldInputClassName}
                />
              </FormField>
              <p className="text-xs text-ink-muted md:col-span-2">
                Em Residenciais, os locais são agrupados pela região. Um local com o mesmo nome da região vira a
                apresentação dela.
              </p>
            </div>
          </fieldset>

          <fieldset className="rounded-sm border border-border/70 bg-card/85 p-5 backdrop-blur-sm md:p-6">
            <legend className="sr-only">Ficha</legend>
            <h2 className="font-display text-2xl text-foreground">Ficha</h2>
            <p className="mt-1 text-sm text-ink-muted">Localização, horário, responsável, acesso… Uma linha por informação.</p>
            <ol className="mt-5 space-y-3">
              {facts.map((f, index) => (
                <li key={f.key} className="grid gap-2 sm:grid-cols-[180px_minmax(0,1fr)_auto]">
                  <input
                    aria-label={`Rótulo da linha ${index + 1}`}
                    list={`${formId}-labels`}
                    value={f.label}
                    onChange={(e) => setFacts((list) => list.map((x) => (x.key === f.key ? { ...x, label: e.target.value } : x)))}
                    placeholder="Rótulo"
                    className={fieldInputClassName}
                  />
                  <textarea
                    aria-label={`Valor da linha ${index + 1}`}
                    value={f.value}
                    rows={f.value.length > 80 ? 3 : 1}
                    onChange={(e) => setFacts((list) => list.map((x) => (x.key === f.key ? { ...x, value: e.target.value } : x)))}
                    placeholder="Valor"
                    className={cn(fieldInputClassName, "resize-y")}
                  />
                  <button
                    type="button"
                    aria-label={`Remover linha ${index + 1}`}
                    onClick={() => setFacts((list) => list.filter((x) => x.key !== f.key))}
                    className="inline-flex size-10 items-center justify-center rounded-sm text-ink-muted transition-colors hover:bg-surface-wine hover:text-foreground"
                  >
                    <X className="size-4" />
                  </button>
                </li>
              ))}
            </ol>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => setFacts((list) => [...list, { key: newKey(), label: "", value: "" }])}
            >
              <Plus className="size-3.5" /> Linha na ficha
            </Button>
          </fieldset>

          <fieldset className="rounded-sm border border-border/70 bg-card/85 p-5 backdrop-blur-sm md:p-6">
            <legend className="sr-only">Descrição</legend>
            <FormField label="Descrição" htmlFor={`${formId}-summary`}>
              <textarea
                id={`${formId}-summary`}
                name="summary"
                rows={7}
                maxLength={MAX_LOCATION_SUMMARY}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Como é o lugar, quem frequenta, que clima tem. Nada que os personagens não saberiam."
                className={cn(fieldInputClassName, "resize-y leading-relaxed")}
              />
            </FormField>
            <p className="mt-2 flex justify-between gap-3 text-xs text-ink-muted">
              <span>Sem spoilers: é o que qualquer jogador lê no Códice.</span>
              <span className="tabular-nums">
                {summary.length}/{MAX_LOCATION_SUMMARY}
              </span>
            </p>
            <div className="mt-4">
              <FormField label="Citação" htmlFor={`${formId}-quote`}>
                <textarea
                  id={`${formId}-quote`}
                  name="quote"
                  rows={2}
                  defaultValue={initial.quote}
                  placeholder="Opcional. Uma frase marcante, sem aspas."
                  className={cn(fieldInputClassName, "resize-y font-display text-base italic")}
                />
              </FormField>
            </div>
          </fieldset>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <fieldset className="rounded-sm border border-border/70 bg-card/85 p-5 backdrop-blur-sm">
            <legend className="sr-only">Publicação</legend>
            <h2 className="font-display text-xl text-foreground">Publicação</h2>
            <div role="radiogroup" aria-label="Situação no Códice" className="mt-4 space-y-2">
              {(
                [
                  ["published", "Publicado", "Aparece no Códice."],
                  ["draft", "Rascunho", "Só o Conselho vê."],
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
                    className={cn("mt-1 size-3 shrink-0 rotate-45 border", status === value ? "border-ornament-gold bg-ornament-gold" : "border-ink-muted/60")}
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
                <input id={`${formId}-order`} name="sortOrder" type="number" min={0} max={99999} defaultValue={initial.sortOrder} className={fieldInputClassName} />
              </FormField>
            </div>
          </fieldset>

          <fieldset className="rounded-sm border border-border/70 bg-card/85 p-5 backdrop-blur-sm">
            <legend className="sr-only">Imagens</legend>
            <h2 className="font-display text-xl text-foreground">Imagens</h2>
            <p className="mt-4 font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">Capa</p>
            <div className="mt-1.5 overflow-hidden rounded-sm border border-border/70 bg-surface-wine">
              {cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover.url} alt="Capa" className="aspect-[4/3] w-full object-cover" />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center text-xs text-ink-muted">Sem capa</div>
              )}
            </div>
            <input
              ref={coverInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              aria-label="Enviar capa"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setCover({ kind: "new", file, url: URL.createObjectURL(file) });
                e.target.value = "";
              }}
            />
            <div className="mt-1.5 flex gap-1.5">
              <Button type="button" variant="outline" size="sm" className="flex-1" onClick={() => coverInput.current?.click()}>
                <ImagePlus className="size-3.5" /> {cover ? "Trocar" : "Enviar"}
              </Button>
              {cover ? (
                <Button type="button" variant="outline" size="sm" aria-label="Remover capa" onClick={() => setCover(null)}>
                  <Trash2 className="size-3.5" />
                </Button>
              ) : null}
            </div>

            <p className="mt-5 font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">Galeria</p>
            <ul className="mt-2 grid grid-cols-3 gap-2">
              {keptGallery.map((g) => (
                <Thumb key={g.path} url={g.url} onRemove={() => setKeptGallery((list) => list.filter((x) => x.path !== g.path))} />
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

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1320px] items-center justify-end gap-3 px-6 py-3 pr-40 sm:pr-48">
          {state.error ? (
            <p role="alert" className="mr-auto text-sm text-accent-crimson-bright">
              {state.error}
            </p>
          ) : null}
          <Button asChild variant="ghost" size="sm">
            <Link href={initial.id ? `/app/conselho/locais/${initial.id}` : "/app/conselho/locais"}>Cancelar</Link>
          </Button>
          <Button type="submit" size="sm" disabled={busy}>
            {busy ? "Salvando…" : initial.id ? "Salvar alterações" : "Cadastrar local"}
          </Button>
        </div>
      </div>
    </form>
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
