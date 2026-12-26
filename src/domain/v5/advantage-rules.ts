import { advantageEntry, advantageName } from "./advantages-guide";
import { normalize } from "./predators";

export type AdvantageContext = {
  lineage: string;
  clan: string | null;
  ancilla: boolean;
  lifeBoon: boolean;
  skills: Record<string, number>;
  disciplines: Record<string, number>;
  bonus: { merits: Record<string, number>; flaws: Record<string, number> };
};

export const caitiffCurse = "Sem Perdição de clã.";
export const caitiffRules = [
  "Caitiff começa com Suspeito (1 ponto fora do orçamento) e não pode adquirir Status na criação.",
  "Em testes sociais contra Membros que conhecem sua linhagem, o narrador pode descontar 1 ou 2 dados, mesmo que o personagem conquiste Status depois.",
  "Elevar uma Disciplina custa 6 × o novo nível em XP.",
];
export const caitiffBane = [caitiffCurse, ...caitiffRules].join(" ");

export function reservedForCaitiff(label: string) {
  return /^(status|suspeito)(?:$|[^a-z0-9])/.test(normalize(label));
}

export function repeatable(name: string) {
  return ["Perdição Folclórica", "Tabu Folclórico", "Segredos da Cidade", "Contatos", "Aliados", "Máscara"].includes(advantageName(name));
}

const detailQuestions = new Map([
  ["Aliados", "Quem são seus aliados?"],
  ["Inimigos", "Quem são seus inimigos?"],
  ["Suspeito", "Em qual seita você é suspeito?"],
  ["Exclusão de Presa", "Qual grupo você exclui da caça?"],
  ["Fama", "Em qual grupo você é famoso?"],
]);

export function detailQuestion(name: string) {
  return detailQuestions.get(advantageName(name));
}

type TraitRow = {
  id: string; custom_label: string | null; original_label?: string | null;
  dots: number; source?: string;
};

// A soma é só para exibição. Nunca devolva pontos do predador ao orçamento editável.
export function displayedTraits(rows: TraitRow[], bonus: Record<string, number>, hasChoices = true) {
  const result: (TraitRow & { predatorDots: number; xpDots: number })[] = [];
  function add(row: TraitRow, predatorDots: number) {
    const name = advantageName(row.custom_label ?? "");
    const match = (predatorDots || advantageEntry(name)) && !repeatable(name) && result.find(other =>
      normalize(advantageName(other.custom_label ?? "")) === normalize(name));
    if (match) {
      match.dots += row.dots;
      match.predatorDots += predatorDots;
      if (row.source === "xp") match.xpDots += row.dots;
    } else {
      result.push({ ...row, predatorDots, xpDots: row.source === "xp" ? row.dots : 0 });
    }
  }
  for (const row of rows) {
    // Fichas antigas gravavam o pacote como linhas. Após a revisão, vale a escolha atual.
    if (row.source === "predator_type" && hasChoices) continue;
    add(row, row.source === "predator_type" ? row.dots : 0);
  }
  for (const [name, dots] of Object.entries(bonus)) {
    add({ id: "predator-" + name, custom_label: name, dots }, dots);
  }
  return result;
}

export function matchesAdvantage(name: string, query: string) {
  const extra = name === "Refúgio" ? "Refúgio Base" : advantageEntry(name)?.page === 9 ? "Refúgio" : "";
  return normalize([name, advantageName(name), extra].join(" ")).includes(normalize(query));
}

type Reference = {
  id: string; name: string; kind: string; lineage_restriction: string | null;
  dots_min: number; dots_max: number;
};
type Pick = { refId: string | null; dots: number; customLabel: string | null };

// O seletor opera em níveis totais. Só a diferença entra no rascunho e no banco.
export function purchasedDots(total: number, granted: number, minimum: number) {
  return granted && total <= granted ? 0 : Math.max(minimum, total - granted);
}

export function draftTraits(catalog: Reference[], items: Pick[], bonus: Record<string, number>) {
  return displayedTraits(items.map((item, index) => ({
    id: String(index), dots: item.dots,
    custom_label: catalog.find(ref => ref.id === item.refId)?.name ?? item.customLabel,
  })), bonus);
}

export function advantageIssues(
  catalog: Reference[], merits: Pick[], flaws: Pick[], ctx: AdvantageContext,
) {
  const errors: string[] = [];
  const selected = new Map<string, number>();
  const seen = new Set<string>();
  for (const [items, flaw] of [[merits, false], [flaws, true]] as const) {
    for (const item of items) {
      if (!item.refId) {
        if (item.dots < 1 || item.dots > 5) errors.push("Escolhas personalizadas custam de 1 a 5 pontos.");
        continue;
      }
      const ref = catalog.find(r => r.id === item.refId);
      if (!ref || (ref.kind === "flaw") !== flaw) {
        errors.push("Remova a opção que não corresponde mais ao catálogo.");
        continue;
      }
      const name = advantageName(ref.name);
      const question = detailQuestion(name);
      if (question && (!item.customLabel?.trim() || normalize(item.customLabel) === normalize(name)))
        errors.push(name + " · " + question);
      if (item.dots < ref.dots_min || item.dots > ref.dots_max)
        errors.push(name + " exige de " + ref.dots_min + " a " + ref.dots_max + " pontos.");
      if (ref.lineage_restriction && ref.lineage_restriction !== ctx.lineage)
        errors.push(name + " exige outra linhagem.");
      if (seen.has(ref.id) && !repeatable(ref.name)) errors.push(name + " não pode ser repetido.");
      seen.add(ref.id);
      selected.set(name, Math.max(item.dots, selected.get(name) ?? 0));
    }
  }
  for (const [items, bonus] of [[merits, ctx.bonus.merits], [flaws, ctx.bonus.flaws]] as const) {
    for (const row of draftTraits(catalog, items, bonus)) {
      if (!row.predatorDots || !row.custom_label) continue;
      const name = advantageName(row.custom_label);
      const ref = catalog.find(item => normalize(advantageName(item.name)) === normalize(name));
      const label = ref ? advantageName(ref.name) : name;
      selected.set(label, Math.max(row.dots, selected.get(label) ?? 0));
      if (ref && row.dots > ref.dots_max)
        errors.push(label + " ultrapassa o limite de " + ref.dots_max + " incluindo o predador.");
    }
  }
  const has = (name: string) => selected.has(name);
  const base = selected.get("Refúgio") ?? 0;
  if (has("Nenhum Refúgio") && (base || [...selected.keys()].some(k => advantageEntry(k)?.page === 9)))
    errors.push("Nenhum Refúgio é incompatível com Refúgio e suas melhorias.");
  for (const name of ["Cela", "Laboratório", "Sala de Operações"]) {
    if (has(name) && base < 2) errors.push(name + " exige Refúgio 2 ou 3.");
  }
  if (base < 2 && (selected.get("Biblioteca") ?? 0) > 1)
    errors.push("Para uma Biblioteca acima de 1 ponto, escolha Refúgio 2 ou 3.");
  for (const name of ["Zerado", "Sapateiro"]) {
    if (has(name) && selected.get("Máscara") !== 2) errors.push(name + " exige Máscara 2.");
  }
  for (const [a, b] of [
    ["Predador Manifesto", "Rebanho"], ["Tio Presas", "Liquidador"],
    ["Sangue Favorecido", "Sangue Confuso"], ["Semblante de Vida", "Carne Morta"],
    ["Vício Incurável", "Dependência"], ["Laço Longo", "Laço Curto"],
  ]) if (has(a) && has(b)) errors.push(a + " é incompatível com " + b + ".");
  if (["Belo", "Deslumbrante", "Feio", "Repulsivo"].filter(has).length > 1)
    errors.push("Escolha apenas um nível de aparência.");
  if (ctx.clan === "ventrue" && (has("Fazendeiro") || has("Esôfago de Ferro")))
    errors.push("Ventrue não pode escolher Fazendeiro ou Esôfago de Ferro.");
  if (ctx.lineage === "caitiff") {
    const labels = [...selected.keys(), ...[...merits, ...flaws]
      .filter(item => !item.refId).map(item => item.customLabel ?? "")].filter(reservedForCaitiff);
    if (labels.some(name => normalize(name).startsWith("status")))
      errors.push("Caitiff não pode começar com Status. Remova a vantagem e redistribua os pontos.");
    if (labels.some(name => normalize(name).startsWith("suspeito")))
      errors.push("Suspeito já vem da linhagem Caitiff. Escolha outro defeito para o orçamento inicial.");
  }
  if (!ctx.lifeBoon && has("Favor de vida")) errors.push("Favor de vida exige autorização da narração.");
  if (!ctx.ancilla && (has("Vivendo no Passado") || has("Arcaico")))
    errors.push("Arcaico e Vivendo no Passado exigem criação ancilla ou mais antiga.");
  if (has("Vontade Temperada") && (ctx.disciplines.dominate || ctx.disciplines.presence))
    errors.push("Vontade Temperada exige Dominação e Presença em zero.");
  if (has("Transparente") && ctx.skills.subterfuge) errors.push("Transparente exige Subterfúgio em zero.");
  if (has("Arcaico") && ctx.skills.technology) errors.push("Arcaico exige Tecnologia em zero.");
  if (has("Analfabeto") && (ctx.skills.academics > 1 || ctx.skills.science > 1))
    errors.push("Analfabeto limita Erudição e Ciência a 1 ponto cada.");
  if (ctx.lineage === "thin_blood") {
    const free = (rows: Pick[]) => rows.filter(row => row.dots === 0).length;
    if (free(merits) < 1 || free(merits) > 3 || free(merits) !== free(flaws))
      errors.push("Sangue-Ralo exige de 1 a 3 pares de Qualidades e Defeitos exclusivos, sem custo em pontos.");
  }
  return errors;
}
