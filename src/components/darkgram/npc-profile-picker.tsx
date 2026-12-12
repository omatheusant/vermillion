"use client";

import { useId, useState } from "react";
import { ProfileForm } from "@/components/darkgram/profile-form";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";

/** Narrador escolhe um NPC sem perfil e cria o perfil dele. */
export function NpcProfilePicker({ npcs }: { npcs: { id: string; name: string }[] }) {
  const id = useId();
  const [npcId, setNpcId] = useState("");
  const npc = npcs.find((n) => n.id === npcId);

  if (npcs.length === 0) {
    return <p className="text-sm text-ink-muted">Todos os NPCs do Códice já têm perfil.</p>;
  }

  return (
    <div className="space-y-5">
      <FormField label="Criar perfil para o NPC" htmlFor={`${id}-npc`}>
        <select id={`${id}-npc`} value={npcId} onChange={(e) => setNpcId(e.target.value)} className={fieldInputClassName}>
          <option value="">Escolha um NPC</option>
          {npcs.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </select>
      </FormField>
      {npc ? <ProfileForm key={npc.id} mode={{ kind: "create", npcId: npc.id, defaultName: npc.name }} submitLabel={`Criar perfil de ${npc.name}`} /> : null}
    </div>
  );
}
