"use server";
import { myCharacter } from "@/lib/night-server";
import { handwritingSchema, preferenceKey, type Handwriting } from "./handwriting";

export async function saveHandwriting(pc: string, value: Handwriting) {
  const parsed = handwritingSchema.safeParse(value);
  if (!parsed.success || !pc) return false;
  const { current, supabase } = await myCharacter(pc);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;
  if (!current || current.id !== pc) return false;
  // Compare revisions so a second tab editing a different character cannot lose its changes.
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data } = await supabase.from("profiles").select("preferences,updated_at").eq("id", user.id).single();
    if (!data || typeof data.preferences !== "object" || Array.isArray(data.preferences)) return false;
    const preferences = { ...data.preferences, [preferenceKey(pc)]: parsed.data };
    const result = await supabase
      .from("profiles")
      .update({ preferences })
      .eq("id", user.id)
      .eq("updated_at", data.updated_at)
      .select("id")
      .maybeSingle();
    if (result.error) return false;
    if (result.data) return true;
  }
  return false;
}
