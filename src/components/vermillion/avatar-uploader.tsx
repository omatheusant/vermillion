"use client";

import { useActionState, useId, useRef } from "react";
import "./vitae.css";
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
        <span className="vitae vitae-avatar grid size-16 shrink-0 place-items-center rounded-full bg-black xl:size-[clamp(4rem,5.2vw,5.5rem)]">
          <span className="vitae-sparks" aria-hidden />
          {currentUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- URL assinada de curta duração
            <img src={currentUrl} alt="" className="size-full rounded-full object-cover" />
          ) : (
            <UserRound aria-hidden className="size-3/5 text-neutral-600" strokeWidth={1} />
          )}
          <AvatarFrame />
          <span className="absolute right-[-8%] bottom-0 z-10 grid size-8 place-items-center rounded-full border border-[#b6aaa4] bg-black">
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

function AvatarFrame() {
  const id = useId();
  const metal = "url(#" + id + "-metal)";
  return (
    <svg aria-hidden="true" className="vitae-frame" viewBox="0 0 100 100" fill="none">
      <defs>
        <linearGradient id={id + "-metal"} x2="1" y2=".25">
          <stop stopColor="#141012" />
          <stop offset=".24" stopColor="#b7a8a1" />
          <stop offset=".42" stopColor="#282022" />
          <stop offset=".52" stopColor="#ebdcd2" />
          <stop offset=".68" stopColor="#302528" />
          <stop offset=".91" stopColor="#a29690" />
          <stop offset="1" stopColor="#151215" />
        </linearGradient>
        <radialGradient id={id + "-ruby"} cx=".38" cy=".32" r=".68">
          <stop stopColor="#ffb19b" />
          <stop offset=".28" stopColor="#dd1426" />
          <stop offset="1" stopColor="#34000a" />
        </radialGradient>
        <g id={id + "-finial"} stroke={metal} strokeWidth=".8" fill="#130e10">
          <path d="M50 -20 Q49 -13 46 -10 L50 8 54 -10 Q51 -13 50 -20Z" />
          <path d="M50 6Q42 -8 34 -3Q40 -11 50 -3Q60 -11 66 -3Q58 -8 50 6Z" />
          <path d="M50 -14L56 -5L50 11L44 -5Z" fill={metal} />
          <path d="M50 -10L53.5 -4L50 3L46.5 -4Z" stroke="#160406" fill={"url(#" + id + "-ruby)"} />
          <path d="M50 -18V-13 M50 4V9" stroke="#ece0d7" strokeWidth=".5" />
        </g>
        <linearGradient id={id + "-flow"} gradientUnits="userSpaceOnUse" x1="-18" y1="77" x2="68" y2="1">
          <stop stopColor="#5a0011" stopOpacity="0" />
          <stop offset=".25" stopColor="#b80021" stopOpacity=".62" />
          <stop offset=".44" stopColor="#f62337" />
          <stop offset=".49" stopColor="#ffd2bc" />
          <stop offset=".54" stopColor="#fb3045" />
          <stop offset=".76" stopColor="#970016" stopOpacity=".65" />
          <stop offset="1" stopColor="#620013" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id + "-flare"}>
          <stop stopColor="#ffe0ce" />
          <stop offset=".14" stopColor="#ff5262" />
          <stop offset=".52" stopColor="#e00018" stopOpacity=".42" />
          <stop offset="1" stopColor="#ab0018" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + "-falloff"}>
          <stop offset=".56" stopColor="black" />
          <stop offset=".66" stopColor="white" />
          <stop offset=".98" stopColor="black" />
        </radialGradient>
        <mask id={id + "-outside"} maskUnits="userSpaceOnUse" x="-30" y="-30" width="160" height="160">
          <rect x="-30" y="-30" width="160" height="160" fill={"url(#" + id + "-falloff)"} />
        </mask>
        <filter id={id + "-smoke"} x="-40%" y="-40%" width="180%" height="180%" colorInterpolationFilters="sRGB">
          <feTurbulence baseFrequency=".035 .052" numOctaves="3" seed="9" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="27" xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation=".85" />
        </filter>
        <g id={id + "-ribbons"} stroke={"url(#" + id + "-flow)"}>
          <path strokeWidth="1.05" d="M-4 71C3 55 -9 45 11 27S30 -11 83 2" />
          <path strokeWidth=".45" d="M1 76C-9 31 10 39 18 15S59 6 76 -8" />
          <path strokeWidth=".65" opacity=".74" d="M-14 57C-18 26 8 42 17 22S51 -3 78 7" />
          <path strokeWidth=".38" d="M-5 64C-6 24 14 37 15 22S33 -10 50 -5S64 4 81 0" />
          <path strokeWidth="1.5" opacity=".35" d="M5 56Q-5 34 12 26T33 8Q45 -3 71 -1" />
          <path strokeWidth=".52" stroke="#ffac9d" opacity=".85" d="M6 33Q12 26 20 19" />
          <ellipse cx="13" cy="25" rx="13" ry="3.6" transform="rotate(-46 13 25)" stroke="none" fill={"url(#" + id + "-flare)"} />
        </g>
      </defs>
      <g className="vitae-vapour" mask={"url(#" + id + "-outside)"} filter={"url(#" + id + "-smoke)"} stroke="#a50d27">
        <path strokeWidth="4" opacity=".34" d="M-4 67Q-34 50 4 34T34 -5 M54 0Q100 -26 101 34 M7 78Q10 114 66 101" />
        <path strokeWidth="1.6" d="M14 80C-4 58 -40 66 -4 38S-8 14 28 10 M66 4Q103 -19 92 18T104 58 M-5 99Q16 77 42 104T93 87" />
      </g>
      <g className="vitae-thread">
        <use href={"#" + id + "-ribbons"} />
        <use href={"#" + id + "-ribbons"} transform="rotate(166 50 50) scale(.96 1.04)" opacity=".84" />
      </g>
      <g className="vitae-thread">
        <use href={"#" + id + "-ribbons"} transform="rotate(-89 50 50) translate(-3 3)" />
        <use href={"#" + id + "-ribbons"} transform="rotate(76 50 50) translate(3 -4)" opacity=".55" />
      </g>
      <use href={"#" + id + "-finial"} />
      <use href={"#" + id + "-finial"} transform="rotate(180 50 50)" />
    </svg>
  );
}
