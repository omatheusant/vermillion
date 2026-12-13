"use client";

import { useActionState, useRef } from "react";
import { Camera, UserRound } from "lucide-react";
import { uploadAvatarAction, type UploadAvatarState } from "@/lib/media-actions";

export function AvatarUploader({ currentUrl, name }: { currentUrl: string | null; name: string }) {
  const [state, formAction, pending] = useActionState<UploadAvatarState, FormData>(uploadAvatarAction, {});
  const picker = useRef<HTMLInputElement>(null);

  return (
    <form action={formAction}>
      <input
        hidden
        ref={picker}
        name="avatar"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => {
          if (event.currentTarget.files?.length) event.currentTarget.form?.requestSubmit();
        }}
      />
      <button
        type="button"
        disabled={pending}
        onClick={() => picker.current?.click()}
        className="flex w-full items-center gap-4 text-left disabled:opacity-60 xl:gap-6"
      >
        <span className="relative grid size-16 shrink-0 place-items-center rounded-full border border-[#de2037] bg-black xl:size-[clamp(4rem,5.2vw,5.5rem)]">
          {currentUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- URL assinada de curta duração
            <img src={currentUrl} alt="" className="size-full rounded-full object-cover" />
          ) : (
            <UserRound aria-hidden className="size-3/5 text-neutral-600" strokeWidth={1} />
          )}
          <span className="absolute right-[-8%] bottom-0 grid size-8 place-items-center rounded-full border border-[#de2037] bg-black">
            <Camera aria-hidden size={18} strokeWidth={1.5} />
          </span>
        </span>
        <span className="min-w-0">
          <strong className="block font-medium uppercase tracking-wide [overflow-wrap:anywhere]">{name}</strong>
          <span className="mt-2 block text-sm">{pending ? "Enviando…" : "Alterar fotografia"}</span>
        </span>
      </button>
      {state.error && <p role="alert" className="mt-2 text-sm text-red-300">{state.error}</p>}
      {state.success && <p role="status" className="mt-2 text-sm">Imagem atualizada.</p>}
    </form>
  );
}
