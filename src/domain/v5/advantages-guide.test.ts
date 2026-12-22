import { describe, expect, it } from "vitest";
import { advantageEntry, advantageName } from "./advantages-guide";
import entries from "./advantages-guide.json";

describe("Vantagens e Defeitos no Acervo", () => {
  it("localiza as entradas pelos nomes antigos e pelos nomes do guia", () => {
    expect(new Set(Object.values(entries).map(entry => entry.name)).size).toBe(112);
    for (const [legacy, entry] of Object.entries(entries)) {
      expect(advantageName(legacy)).toBe(entry.name);
      expect(advantageEntry(entry.name)).toEqual(entry);
      expect(entry.page).toBeGreaterThanOrEqual(4);
      expect(entry.page).toBeLessThanOrEqual(16);
      expect(entry.description.length).toBeGreaterThan(30);
      expect(entry.description.length).toBeLessThanOrEqual(120);
    }
  });

  it("distingue os efeitos de Laço e preserva as escolhas fora do guia", () => {
    expect(advantageEntry("Escravo do Vínculo")).toMatchObject({ name: "Viciado em Laço", page: 13 });
    expect(advantageEntry("Vínculo Duradouro")?.description).toContain("três meses");
    expect(advantageEntry("Identidade Falsa")).toMatchObject({ name: "Máscara", page: 5 });
    expect(advantageName("Peão de Dívida")).toBe("Peão de Dívida");
    expect(advantageEntry("Personalizado")).toBeUndefined();
  });
});
