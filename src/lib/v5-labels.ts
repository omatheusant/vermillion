import type { AttributeId, SkillId } from "@/domain/v5";

/** Rótulos PT-BR compartilhados entre wizard, Ficha Viva e Conselho. */
export const ATTRIBUTE_LABELS: Record<AttributeId, string> = {
  strength: "Força",
  dexterity: "Destreza",
  stamina: "Vigor",
  charisma: "Carisma",
  manipulation: "Manipulação",
  composure: "Autocontrole",
  intelligence: "Inteligência",
  wits: "Raciocínio",
  resolve: "Determinação",
};

export const SKILL_LABELS: Record<SkillId, string> = {
  athletics: "Atletismo",
  brawl: "Briga",
  craft: "Ofícios",
  drive: "Condução",
  firearms: "Armas de Fogo",
  larceny: "Ladroagem",
  melee: "Armas Brancas",
  stealth: "Furtividade",
  survival: "Sobrevivência",
  animal_ken: "Empatia com Animais",
  etiquette: "Etiqueta",
  insight: "Sagacidade",
  intimidation: "Intimidação",
  leadership: "Liderança",
  performance: "Performance",
  persuasion: "Persuasão",
  streetwise: "Manha",
  subterfuge: "Subterfúgio",
  academics: "Erudição",
  awareness: "Percepção",
  finance: "Finanças",
  investigation: "Investigação",
  medicine: "Medicina",
  occult: "Ocultismo",
  politics: "Política",
  science: "Ciência",
  technology: "Tecnologia",
};

export const DISCIPLINE_LABELS: Record<string, string> = {
  animalism: "Animalismo",
  auspex: "Auspícios",
  blood_sorcery: "Feitiçaria de Sangue",
  celerity: "Celeridade",
  dominate: "Dominação",
  fortitude: "Fortitude",
  obfuscate: "Ofuscação",
  oblivion: "Oblívio",
  potence: "Potência",
  presence: "Presença",
  protean: "Proteanismo (Metamorfose)",
  thin_blood_alchemy: "Alquimia de Sangue-Ralo",
};

export const SECT_LABELS: Record<string, string> = {
  camarilla: "Camarilla",
  sabbat: "Sabá",
  independent: "Independente",
};

export const LINEAGE_LABELS: Record<string, string> = {
  clan: "Clã",
  caitiff: "Caitiff",
  thin_blood: "Sangue-Ralo",
};
