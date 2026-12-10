"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export interface WaitlistActionState {
  error?: string;
  success?: string;
}

const waitlistSchema = z.object({
  email: z.string().min(1, "Email é obrigatório.").email("Email inválido."),
  discordUsername: z
    .string()
    .min(2, "Informe seu usuário do Discord.")
    .max(32, "Nome de usuário do Discord inválido."),
});

export async function joinWaitlistAction(
  _prevState: WaitlistActionState,
  formData: FormData,
): Promise<WaitlistActionState> {
  const parsed = waitlistSchema.safeParse({
    email: formData.get("email"),
    discordUsername: formData.get("discordUsername"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("waitlist_entries").insert({
    email: parsed.data.email,
    discord_username: parsed.data.discordUsername,
  });

  if (error) {
    if (error.code === "23505") {
      return { success: "Este email já está na lista de espera — você será avisado quando a crônica abrir." };
    }
    return { error: "Não foi possível te inscrever agora. Tente novamente em instantes." };
  }

  return { success: "Inscrição confirmada! Avisaremos por email quando a crônica abrir em janeiro." };
}
