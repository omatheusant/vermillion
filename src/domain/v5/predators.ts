import type { DisciplineId, SkillId } from "./types";

export type Points = Record<string, number>;
export interface Predator {
  id: string;
  name: string;
  habit: string;
  summary: string;
  source: string;
  disciplines: DisciplineId[];
  specs: [SkillId, string][];
  humanity: number;
  merits: Points;
  flaws: Points;
  fields?: Record<string, string>;
  splits?: [string, string, string, number, boolean?][];
  choices?: [string, string[], number, boolean?][];
}

export const predators: Predator[] = [
  {
    id: "consensualist",
    name: "Consensualista",
    habit: "com permissão",
    summary: "Humanidade +1. Segredo Sombrio 1 (Quebrador da Máscara) e Exclusão de Presa 1 (sem consentimento).",
    source: "LB 175–178",
    disciplines: ["auspex", "fortitude"],
    specs: [["medicine", "Flebotomia"], ["persuasion", "Bolsas"]],
    humanity: 1,
    merits: {},
    flaws: {"Segredo Sombrio (Quebrador da Máscara)": 1, "Exclusão de Presa (sem consentimento)": 1},
    fields: {"consent": "Consentimento e risco de exposição"},
  },
  {
    id: "farmer",
    name: "Fazendeiro",
    habit: "sangue animal",
    summary: "Humanidade +1. Defeito de Alimentação Fazendeiro 2.",
    source: "LB 175–178",
    disciplines: ["animalism", "protean"],
    specs: [["animal_ken", "@animal"], ["survival", "Caça"]],
    humanity: 1,
    merits: {},
    flaws: {"Fazendeiro": 2},
  },
  {
    id: "osiris",
    name: "Osíris",
    habit: "fãs ou devotos",
    summary: "Distribuir 3 pontos entre Fama e Rebanho e 2 entre Inimigos e Defeitos Míticos.",
    source: "LB 175–178",
    disciplines: ["blood_sorcery", "presence"],
    specs: [["occult", "@tradição"], ["performance", "@área de entretenimento"]],
    humanity: 0,
    merits: {},
    flaws: {},
    fields: {"audience": "Público ou grupo de devotos que conhece você"},
    splits: [["fame", "Fama", "Rebanho", 3], ["enemy", "Inimigo", "Defeitos Míticos", 2,true]],
  },
  {
    id: "bagger",
    name: "Sacoleiro",
    habit: "sangue armazenado",
    summary: "Esôfago de Ferro 3 e Inimigo 2.",
    source: "LB 175–178",
    disciplines: ["blood_sorcery", "obfuscate"],
    specs: [["larceny", "Abrir Fechaduras"], ["streetwise", "Mercado Negro"]],
    humanity: 0,
    merits: {"Esôfago de Ferro": 3},
    flaws: {"Inimigo": 2},
  },
  {
    id: "sandman",
    name: "Homem da Areia",
    habit: "pessoas adormecidas",
    summary: "Recursos +1.",
    source: "LB 175–178",
    disciplines: ["auspex", "obfuscate"],
    specs: [["medicine", "Anestésicos"], ["stealth", "Invasão"]],
    humanity: 0,
    merits: {"Recursos": 1},
    flaws: {},
    fields: {"income": "Origem dos Recursos"},
  },
  {
    id: "blood_leech",
    name: "Sanguessuga",
    habit: "sangue vampírico",
    summary: "Humanidade −1 e Potência de Sangue +1. Exclusão de Presa 2 (mortais) e uma escolha entre Segredo Sombrio 2 (Diablerista) ou Segregado 2.",
    source: "LB 175–178",
    disciplines: ["celerity", "protean"],
    specs: [["brawl", "Membros"], ["stealth", "contra Membros"]],
    humanity: -1,
    merits: {},
    flaws: {"Exclusão de Presa (mortais)": 2},
    fields: {"secret": "Segredo ou grupo que o rejeita"},
    splits: [],
    choices: [["flaw", ["Segredo Sombrio (Diablerista)", "Segregado"], 2,true]],
  },
  {
    id: "scene_queen",
    name: "Rainha da Cena",
    habit: "uma subcultura",
    summary: "Fama 1 e Contatos 1. Escolher Rejeitado 1 (Influência fora da cena) ou Exclusão de Presa 1 (uma subcultura diferente).",
    source: "LB 175–178",
    disciplines: ["dominate", "potence"],
    specs: [["etiquette", "@cena"], ["leadership", "@cena"], ["streetwise", "@cena"]],
    humanity: 0,
    merits: {"Fama": 1, "Contatos": 1},
    flaws: {},
    fields: {"scene": "Cena ou subcultura em que você é famoso"},
    splits: [],
    choices: [["flaw", ["Rejeitado (Influência fora da cena)", "Exclusão de Presa"], 1,true]],
  },
  {
    id: "siren",
    name: "Sereia",
    habit: "sedução",
    summary: "Visual Belo 2 e Inimigo 1.",
    source: "LB 175–178",
    disciplines: ["fortitude", "presence"],
    specs: [["persuasion", "Sedução"], ["subterfuge", "Sedução"]],
    humanity: 0,
    merits: {"Visual Belo": 2},
    flaws: {"Inimigo": 1},
  },
  {
    id: "cleaver",
    name: "Trinchador",
    habit: "família ou amigos",
    summary: "Segredo Sombrio 1 (Trinchador) e Rebanho 2.",
    source: "LB 175–178",
    disciplines: ["dominate", "animalism"],
    specs: [["persuasion", "Manipulação psicológica"], ["subterfuge", "Encobrimento"]],
    humanity: 0,
    merits: {"Rebanho": 2},
    flaws: {"Segredo Sombrio (Trinchador)": 1},
  },
  {
    id: "alleycat",
    name: "Vira-lata",
    habit: "confronto direto",
    summary: "Humanidade −1 e 3 pontos em Contatos criminosos.",
    source: "LB 175–178",
    disciplines: ["celerity", "potence"],
    specs: [["intimidation", "Assalto à Mão Armada"], ["brawl", "Agarramento"]],
    humanity: -1,
    merits: {"Contatos": 3},
    flaws: {},
    fields: {"circle": "Meio criminoso"},
  },
  {
    id: "extortionist",
    name: "Extorsionista",
    habit: "sangue por proteção ou serviços",
    summary: "Distribuir 3 pontos entre Contatos e Recursos. Inimigo 2.",
    source: "PG 106–109",
    disciplines: ["dominate", "potence"],
    specs: [["intimidation", "Coerção"], ["larceny", "Segurança"]],
    humanity: 0,
    merits: {},
    flaws: {"Inimigo": 2},
    fields: {},
    splits: [["contacts", "Contatos", "Recursos", 3]],
  },
  {
    id: "graverobber",
    name: "Saqueador de Túmulos",
    habit: "hospitais e locais de luto",
    summary: "Esôfago de Ferro 3, Refúgio 1 e Defeito de Rebanho Predador Manifesto 2.",
    source: "PG 106–109",
    disciplines: ["fortitude", "oblivion"],
    specs: [["occult", "Ritos funerários"], ["medicine", "Cadáveres"]],
    humanity: 0,
    merits: {"Esôfago de Ferro": 3, "Refúgio": 1},
    flaws: {"Predador Manifesto": 2},
  },
  {
    id: "grim_reaper",
    name: "Ceifador",
    habit: "pessoas à beira da morte",
    summary: "Humanidade +1. Aliados 1 ou Influência 1 no meio médico. Exclusão de Presa 1 (mortais saudáveis).",
    source: "PG 106–109",
    disciplines: ["auspex", "oblivion"],
    specs: [["awareness", "Morte"], ["larceny", "Falsificação"]],
    humanity: 1,
    merits: {},
    flaws: {"Exclusão de Presa (mortais saudáveis)": 1},
    fields: {},
    splits: [],
    choices: [["medical", ["Aliados", "Influência"], 1]],
  },
  {
    id: "montero",
    name: "Monteiro",
    habit: "caçada com ajuda de lacaios",
    summary: "Lacaios 2 e Humanidade −1.",
    source: "PG 106–109",
    disciplines: ["dominate", "obfuscate"],
    specs: [["leadership", "Grupo de caça"], ["stealth", "Tocaia"]],
    humanity: -1,
    merits: {"Lacaios": 2},
    flaws: {},
  },
  {
    id: "pursuer",
    name: "Perseguidor",
    habit: "vigilância da rotina da presa",
    summary: "Sabujo de Sangue 1, Contatos 1 no território de caça e Humanidade −1.",
    source: "PG 106–109",
    disciplines: ["animalism", "auspex"],
    specs: [["investigation", "Análise de perfil"], ["stealth", "Seguir alguém"]],
    humanity: -1,
    merits: {"Sabujo de Sangue": 1, "Contatos": 1},
    flaws: {},
    fields: {"territory": "Território de caça"},
  },
  {
    id: "trapdoor",
    name: "Armadilheiro",
    habit: "atração de presas para seu território",
    summary: "Refúgio 1. Escolher mais 1 ponto entre Lacaios, Rebanho ou Refúgio. Escolher o Defeito de Refúgio Assustador 1 ou Assombrado 1.",
    source: "PG 106–109",
    disciplines: ["protean", "obfuscate"],
    specs: [["persuasion", "Publicidade"], ["stealth", "Emboscadas"], ["stealth", "Armadilhas"]],
    humanity: 0,
    merits: {"Refúgio": 1},
    flaws: {},
    fields: {"manifestation": "Manifestação do Defeito"},
    splits: [],
    choices: [["extra", ["Lacaios", "Rebanho", "Refúgio"], 1], ["flaw", ["Assustador", "Assombrado"], 1,true]],
  },
];

export type Hunt = { type: string; discipline: string; specialty: string; answers: Record<string, string> };
export const emptyHunt: Hunt = { type: "", discipline: "", specialty: "", answers: {} };
export const specKey = (s: [SkillId, string], index: number) => s[0] + (index === 2 && s[0] === "stealth" ? "_trap" : "");

export function restriction(id: string, clan: string | null, potency: number) {
  if (clan === "ventrue" && ["farmer", "bagger"].includes(id)) return "A Perdição Ventrue impede este método.";
  if (id === "farmer" && potency >= 3) return "Fazendeiro exige Potência de Sangue inferior a 3.";
  if (clan === "ventrue" && id === "graverobber") return "Esôfago de Ferro conflita com Ventrue. Consulte a narração.";
  if (clan === "nosferatu" && id === "siren") return "Belo conflita com a Perdição Nosferatu. Consulte a narração.";
}

export function eligible(p: Predator, clan: string | null) {
  return p.disciplines.filter(d => d !== "blood_sorcery" || clan === "tremere" || clan === "banu_haqim");
}

export function huntEffects(h: Hunt, clan: string | null, potency: number, thin = false) {
  const p = predators.find(x => x.id === h.type);
  const issues: string[] = [];
  const fields: Record<string, string> = { ...p?.fields };
  const merits: Points = { ...p?.merits };
  const flaws: Points = { ...p?.flaws };
  const a = h.answers;
  if (!p || thin) {
    if (thin ? h.type : h.type !== "newborn") issues.push(thin ? "Sangue-Ralo não recebe pacote." : "Confirme o método de caça ou o enquadramento de recém-Abraçado.");
    return { issues, fields: {} as Record<string,string>, merits: {} as Points, flaws: {} as Points, humanity: 0, potency: 0 };
  }

  const blocked = restriction(p.id, clan, potency);
  if (blocked) issues.push(blocked);
  const discipline = eligible(p, clan).find(d => d === h.discipline);
  if (!discipline) issues.push("Escolha uma Disciplina elegível do predador.");
  const spec = p.specs.find((s,i) => specKey(s,i) === h.specialty);
  if (!spec) issues.push("Escolha a especialização do predador.");
  const focus = spec?.[1] ?? "";
  if (focus.startsWith("@") && focus !== "@cena") fields[h.specialty] = "Especialização · " + focus.slice(1);
  const label = focus === "@cena" ? a.scene : focus.startsWith("@") ? a[h.specialty] : focus;

  for (const [key, names, dots, flaw] of p.choices ?? []) {
    const index = names.findIndex((_,i) => a[key] === String(i));
    if (index < 0) issues.push("Escolha uma opção entre " + names.join(" e ") + ".");
    else {
      const target = flaw ? flaws : merits;
      target[names[index]] = (target[names[index]] ?? 0) + dots;
    }
  }
  for (const [key, left, right, total, flaw] of p.splits ?? []) {
    const target = flaw ? flaws : merits;
    const values = [a[key], a[key+"Other"]].map(v => /^[0-3]$/.test(v ?? "0") ? Number(v || 0) : NaN);
    if (values[0]) target[left] = values[0];
    if (values[1]) target[right] = values[1];
    const rest = total - values[0] - values[1];
    if (rest !== 0) issues.push(left + " e " + right + " · " + (rest > 0 ? "faltam " + rest : "distribuição inválida") + " de " + total + " pontos.");
  }
  if (flaws.Inimigo) Object.assign(fields, { enemyName: "Inimigo · pessoa ou grupo", bond: "Vínculo com o inimigo", reason: "Motivo da hostilidade" });
  if (flaws["Defeitos Míticos"]) fields.myth = "Defeitos Míticos e seus efeitos";
  if (p.id === "osiris" && merits.Fama) fields.fameDetail = "Origem da fama";
  if (p.id === "extortionist" && merits.Recursos) fields.income = "Origem dos Recursos";
  if (merits.Refúgio) Object.assign(fields, { place: "Refúgio · nome ou referência", description: "Descrição e ligação com o local" });
  for (const name of ["Contatos", "Rebanho", "Lacaios", "Aliados", "Influência"]) {
    if (!merits[name]) continue;
    fields.who = name + (p.id === "grim_reaper" ? " · pessoa ou instituição médica" : " · identifique cada pessoa ou grupo");
    fields.relation = "Função e vínculo de cada um com o personagem";
  }
  if (flaws["Exclusão de Presa"]) {
    fields.excluded = "Outra subcultura excluída";
    if (a.excluded && normalize(a.excluded) === normalize(a.scene ?? "")) issues.push("A exclusão deve indicar uma subcultura diferente.");
  }
  for (const [key, title] of Object.entries(fields)) if (!a[key]?.trim()) issues.push("Preencha " + title + ".");
  return { issues, fields, merits, flaws, discipline, humanity: p.humanity, potency: Number(p.id === "blood_leech"),
    specialty: spec && { skillId: spec[0], label: label?.trim() ?? "", origin: "predator" as const } };
}

export function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu,"").trim().replace(/\s+/g," ").toLowerCase();
}
