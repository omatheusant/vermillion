// V5 Corebook, p. 216, edição usada pela crônica.
export function bloodEffects(potency: number): [string, string][] {
  const surge = Math.ceil(potency / 2);
  const penalty = [];
  if (potency === 2) penalty.push("Sangue animal ou de bolsa sacia metade da Fome.");
  if (potency >= 3) penalty.push("Sangue animal ou de bolsa não sacia.");
  if (potency >= 4) penalty.push(`Cada humano sacia ${potency === 10 ? 3 : potency >= 6 ? 2 : 1} a menos.`);
  if (potency >= 5) penalty.push(`Para baixar a Fome de ${potency >= 8 ? 3 : 2}, é preciso drenar um humano até a morte.`);
  return [
    ["Surto de Sangue", "+" + surge],
    ["Cura por teste", [1,1,2,2,3,3,3,3,4,4,5][potency] + " de dano superficial"],
    ["Bônus de poderes", "+" + Math.floor(potency / 2)],
    ["Repetir teste de Despertar", surge ? "Até o nível " + surge : "Não"],
    ["Penalidade alimentar", penalty.join(" ") || "Nenhuma"],
    ["Severidade da maldição", String(surge)],
  ];
}
