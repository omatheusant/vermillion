"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div role="alert" className="space-y-4 p-8 text-center">
    <p>Não foi possível carregar a ficha ou o catálogo.</p>
    <button className="underline" onClick={reset}>Tentar novamente</button>
  </div>;
}
