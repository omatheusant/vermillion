"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import { Button } from "@/components/ui/button";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";
import { StaffTable, StaffTableHead, StaffTableRow, StaffTableCell, StaffEmptyState } from "@/components/vermillion/staff-table";
import {
  createLibraryDocumentAction,
  deleteLibraryDocumentAction,
  updateLibraryCoverAction,
  type LibraryActionState,
} from "@/lib/library-actions";
import { LIBRARY_CATEGORIES, type LibraryCategorySlug } from "@/lib/library-categories";
import type { LibraryDocument } from "@/lib/library";

const initialState: LibraryActionState = {};

export function LibraryAdmin({ documents }: { documents: LibraryDocument[] }) {
  const [isAdding, setIsAdding] = useState(false);

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl text-foreground md:text-4xl">O Acervo</h1>
          <p className="mt-2 text-sm text-ink-muted">
            {documents.length} {documents.length === 1 ? "volume publicado" : "volumes publicados"} para os jogadores.
          </p>
        </div>
        {!isAdding ? (
          <Button type="button" variant="outline" size="sm" onClick={() => setIsAdding(true)}>
            <Plus className="size-3.5" /> Adicionar volume
          </Button>
        ) : null}
      </div>

      {isAdding ? <LibraryUploadForm onDone={() => setIsAdding(false)} /> : null}

      <div className="mt-6">
        {documents.length === 0 ? (
          <StaffEmptyState>Nenhum volume no Acervo ainda.</StaffEmptyState>
        ) : (
          <StaffTable>
            <StaffTableHead columns={["Capa", "Título", "Categorias", "Páginas", "", " "]} />
            <tbody>
              {documents.map((doc) => (
                <LibraryRow key={doc.id} document={doc} />
              ))}
            </tbody>
          </StaffTable>
        )}
      </div>
    </div>
  );
}

function CoverEditor({ document }: { document: LibraryDocument }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [preview, setPreview] = useState<string>();
  const [error, setError] = useState<string>();

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  function save(form: FormData) {
    setError(undefined);
    start(async () => {
      const result = await updateLibraryCoverAction(document.id, form);
      if (result.error) setError(result.error);
      else dialog.current?.close();
    });
  }

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => dialog.current?.showModal()}>
        Editar capa
      </Button>
      <dialog ref={dialog} aria-label={`Editar capa de ${document.title}`}
        className="m-auto w-[min(92vw,28rem)] rounded-md border border-border bg-black p-6 text-foreground backdrop:bg-black/80"
        onCancel={(e) => { if (pending) e.preventDefault(); }}
        onClose={(e) => {
          e.currentTarget.querySelector("form")?.reset();
          setPreview(undefined);
          setError(undefined);
        }}>
        <form className="space-y-4" onSubmit={(e) => {
          e.preventDefault();
          save(new FormData(e.currentTarget));
        }}>
          <h2 className="text-lg">Capa de {document.title}</h2>
          {(preview || document.coverUrl) && (
            // eslint-disable-next-line @next/next/no-img-element -- prévia local ou URL assinada
            <img className="mx-auto h-48 max-w-full object-contain" src={preview || document.coverUrl || undefined}
              alt={preview ? "Prévia da nova capa" : "Capa atual"} />
          )}
          <label className="block text-sm">
            JPEG, PNG ou WebP de até 5 MB
            <input className="mt-2 block w-full text-xs" type="file" name="cover" required
              accept="image/jpeg,image/png,image/webp" disabled={pending}
              onChange={(e) => {
                const file = e.target.files?.[0];
                setPreview(file ? URL.createObjectURL(file) : undefined);
                setError(undefined);
              }} />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={!preview || pending}>Salvar capa</Button>
            {document.coverUrl && (
              <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => {
                if (!window.confirm("Remover a capa e mostrar o título na capa padrão?")) return;
                const form = new FormData();
                form.set("remove", "true");
                save(form);
              }}>Remover capa</Button>
            )}
            <Button type="button" variant="outline" size="sm" disabled={pending}
              onClick={() => dialog.current?.close()}>Cancelar</Button>
          </div>
        </form>
      </dialog>
    </>
  );
}

function LibraryRow({ document }: { document: LibraryDocument }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function handleDelete() {
    if (!window.confirm(`Remover "${document.title}" do Acervo? Essa ação não pode ser desfeita.`)) return;
    startTransition(async () => {
      const result = await deleteLibraryDocumentAction(document.id);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <StaffTableRow>
      <StaffTableCell>
        {document.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- URL assinada e efêmera, não compensa next/image
          <img src={document.coverUrl} alt="" className="h-14 w-10 rounded-sm object-cover" />
        ) : (
          <div className="h-14 w-10 rounded-sm border border-dashed border-border" aria-hidden="true" />
        )}
      </StaffTableCell>
      <StaffTableCell>
        <p className="text-foreground">{document.title}</p>
        {document.subtitle ? <p className="text-xs text-ink-muted">{document.subtitle}</p> : null}
      </StaffTableCell>
      <StaffTableCell className="text-ink-muted">
        {document.categories.map((c) => LIBRARY_CATEGORIES[c].label).join(" · ")}
      </StaffTableCell>
      <StaffTableCell className="tabular-nums text-ink-muted">{document.pageCount ?? "—"}</StaffTableCell>
      <StaffTableCell><CoverEditor document={document} />{error ? <span className="text-xs text-accent-crimson-bright">{error}</span> : null}</StaffTableCell>
      <StaffTableCell>
        <Button type="button" variant="destructive" size="icon-sm" disabled={isPending} onClick={handleDelete} aria-label="Remover volume">
          <Trash2 className="size-3.5" />
        </Button>
      </StaffTableCell>
    </StaffTableRow>
  );
}

const CATEGORY_SLUGS = Object.keys(LIBRARY_CATEGORIES) as LibraryCategorySlug[];

function LibraryUploadForm({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(createLibraryDocumentAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state.success) return;
    formRef.current?.reset();
    onDone();
    router.refresh();
    // onDone/router são estáveis o bastante aqui; só queremos reagir à mudança de state.success.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.success]);

  return (
    <VelvetCard className="mt-4 space-y-4">
      <form ref={formRef} action={formAction} className="space-y-4">
        <FormField label="Título" htmlFor="library-title">
          <input id="library-title" name="title" required className={fieldInputClassName} />
        </FormField>

        <FormField label="Subtítulo (opcional)" htmlFor="library-subtitle">
          <input id="library-subtitle" name="subtitle" className={fieldInputClassName} />
        </FormField>

        <FormField label="Descrição (opcional)" htmlFor="library-description">
          <textarea id="library-description" name="description" rows={3} className={`${fieldInputClassName} resize-none`} />
        </FormField>

        <div className="space-y-1.5">
          <span className="font-badge text-[0.7rem] uppercase tracking-[0.1em] text-ink-muted">Categorias</span>
          <div className="flex flex-wrap gap-3">
            {CATEGORY_SLUGS.map((slug) => (
              <label key={slug} className="flex items-center gap-1.5 text-sm text-foreground">
                <input type="checkbox" name="categories" value={slug} className="accent-accent-crimson-deep" />
                {LIBRARY_CATEGORIES[slug].label}
              </label>
            ))}
          </div>
        </div>

        <FormField label="Número de páginas (opcional)" htmlFor="library-page-count">
          <input id="library-page-count" name="pageCount" type="number" min={1} className={fieldInputClassName} />
        </FormField>

        <FormField label="Arquivo PDF" htmlFor="library-pdf">
          <input id="library-pdf" name="pdf" type="file" accept="application/pdf" required className="text-xs text-ink-muted" />
        </FormField>

        <FormField label="Capa (opcional)" htmlFor="library-cover" help={<span className="normal-case text-ink-muted/70">— se não enviar, o volume usa a capa padrão com o título</span>}>
          <input id="library-cover" name="cover" type="file" accept="image/jpeg,image/png,image/webp" className="text-xs text-ink-muted" />
        </FormField>

        {state.error ? <p className="text-sm text-accent-crimson-bright">{state.error}</p> : null}

        <div className="flex gap-2">
          <Button type="submit" size="sm" disabled={isPending}>
            {isPending ? "Enviando..." : "Publicar volume"}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onDone} disabled={isPending}>
            Cancelar
          </Button>
        </div>
      </form>
    </VelvetCard>
  );
}
