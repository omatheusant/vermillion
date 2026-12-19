import entries from "./advantages-guide.json";

// Preserve os nomes do banco nas regras, nos identificadores e nos registros antigos.
const byName = new Map(Object.entries(entries));
for (const entry of byName.values()) byName.set(entry.name, entry);

export function advantageEntry(name: string) {
  return byName.get(name);
}

export function advantageName(name: string) {
  return advantageEntry(name)?.name ?? name;
}
