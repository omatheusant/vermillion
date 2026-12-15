"use client";

import { useId, useState } from "react";
import { ProfileForm } from "@/components/darkgram/profile-form";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";

export function StaffProfilePicker({ kind, options }: { kind: "npc" | "location"; options: { id: string; name: string }[] }) {
  const id = useId();
  const [selectedId, setSelectedId] = useState("");
  const label = kind === "npc" ? "NPC" : "estabelecimento";
  const owner = options.find((n) => n.id === selectedId);

  if (options.length === 0) {
    return <p className="text-sm text-ink-muted">Nenhum {label} disponível para criar perfil.</p>;
  }

  return (
    <div className="space-y-5">
      <FormField label={`Criar perfil para o ${label}`} htmlFor={`${id}-owner`}>
        <select id={`${id}-owner`} value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className={fieldInputClassName}>
          <option value="">Escolha um {label}</option>
          {options.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </select>
      </FormField>
      {owner ? (
        <ProfileForm
          key={owner.id}
          mode={{
            kind: "create",
            defaultName: owner.name,
            ...(kind === "npc" ? { npcId: owner.id } : { locationId: owner.id }),
          }}
          submitLabel={`Criar perfil de ${owner.name}`}
        />
      ) : null}
    </div>
  );
}
