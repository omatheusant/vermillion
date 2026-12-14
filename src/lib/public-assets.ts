import { MANAGED_PUBLIC_DIRS, PUBLIC_ASSETS } from "./public-assets.generated";

const present = new Set(PUBLIC_ASSETS);

/**
 * `false` só para arte opcional de public/ (fundos, landing, seções, clãs)
 * que ainda não foi adicionada — evita pedir um arquivo que daria 404.
 * Qualquer outra URL (Storage, /dashboard, etc.) é considerada presente.
 */
export function publicAssetExists(src: string | null | undefined): src is string {
  if (!src) return false;
  if (!MANAGED_PUBLIC_DIRS.some((dir) => src.startsWith(dir))) return true;
  return present.has(src.split("?")[0]);
}
