"use server";

import { redirect } from "next/navigation";
import { createCharacterDraft } from "@/lib/characters";
import { schedulePortalDelivery } from "@/lib/portal-delivery";

export async function startEmbraceAction() {
  const character = await createCharacterDraft("Personagem sem nome");
  schedulePortalDelivery();
  redirect(`/app/personagens/${character.id}/editar/1`);
}
