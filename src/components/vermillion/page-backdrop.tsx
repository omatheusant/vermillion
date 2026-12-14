"use client";

import { usePathname } from "next/navigation";
import { backdropUrl, resolveBackdrop } from "@/lib/page-backdrops";
import { publicAssetExists } from "@/lib/public-assets";

const VEIL = {
  showcase:
    "radial-gradient(ellipse 120% 90% at 50% 20%, transparent 30%, color-mix(in oklab, var(--bg-obsidian) 85%, transparent) 100%)," +
    "linear-gradient(to bottom, color-mix(in oklab, var(--bg-obsidian) 45%, transparent), color-mix(in oklab, var(--bg-obsidian) 80%, transparent))",
  work:
    "radial-gradient(ellipse 120% 90% at 50% 20%, transparent 30%, color-mix(in oklab, var(--bg-obsidian) 88%, transparent) 100%)," +
    "linear-gradient(to bottom, color-mix(in oklab, var(--bg-obsidian) 66%, transparent), color-mix(in oklab, var(--bg-obsidian) 88%, transparent))",
} as const;

/**
 * Arte de fundo fixa da página atual (ver `src/lib/page-backdrops.ts`),
 * sob um véu escuro que preserva o contraste do texto. Fica presa à tela
 * (elemento `fixed`, funciona também no iOS) enquanto o conteúdo rola.
 */
export function PageBackdrop() {
  const pathname = usePathname();
  const backdrop = resolveBackdrop(pathname);
  if (!backdrop) return null;

  return (
    <div aria-hidden="true" data-page-backdrop className="pointer-events-none fixed inset-0 -z-10">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          // Só camadas cujo arquivo existe: arte ausente não vira um 404.
          backgroundImage:
            backdrop.layers
              .map(backdropUrl)
              .filter(publicAssetExists)
              .map((u) => `url("${u}")`)
              .join(", ") || undefined,
        }}
      />
      <div className="absolute inset-0" style={{ background: VEIL[backdrop.tone] }} />
    </div>
  );
}
