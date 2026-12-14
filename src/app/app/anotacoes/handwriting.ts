import { z } from "zod";
import type { Json } from "@/lib/supabase/database.types";

export const styles = {
  "Elegantes e aristocráticas": ["Pinyon Script", "Great Vibes", "Mrs Saint Delafield", "Allura"],
  "Naturais e expressivas": ["Parisienne", "La Belle Aurore", "Dancing Script", "Caveat"],
  "Simples e desordenadas": ["Patrick Hand", "Nothing You Could Do", "Reenie Beanie", "Rock Salt"],
} as const;
export const inks = {
  Preto: "#14100f",
  Sépia: "#522912",
  "Vermelho sangue": "#780014",
  "Azul escuro": "#122e53",
  "Violeta escuro": "#41204f",
};
export const handwritingSchema = z.object({
  font: z.enum(Object.values(styles).flat()),
  size: z.number().int().min(80).max(135),
  ink: z.enum(Object.keys(inks) as (keyof typeof inks)[]),
});
export type Handwriting = z.infer<typeof handwritingSchema>;
export const standard: Handwriting = { font: "Caveat", size: 100, ink: "Sépia" };
export function preferenceKey(pc: string) {
  return "diary_handwriting_" + pc;
}
export function readHandwriting(preferences: Json | undefined, pc: string) {
  if (!preferences || typeof preferences !== "object" || Array.isArray(preferences)) return standard;
  const value = handwritingSchema.safeParse(preferences[preferenceKey(pc)]);
  return value.success ? value.data : standard;
}
