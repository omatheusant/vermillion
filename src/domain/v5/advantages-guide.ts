import entries from "./advantages-guide.json";

// Preserve os nomes do banco nas regras, nos identificadores e nos registros antigos.
const byName = new Map(Object.entries(entries));
for (const entry of byName.values()) byName.set(entry.name, entry);

byName.set("Refúgio Base", entries.Refúgio);
byName.set("Visual Belo", entries.Belo);
byName.set("Inimigo", entries.Inimigos);

export function advantageEntry(name: string) {
  return byName.get(name);
}

export function advantageName(name: string) {
  return advantageEntry(name)?.name ?? name;
}

// Opções do catálogo sem verbete próprio no PDF.
export const extraEffects = new Map([
  ["Sangue Corruptor", "Mortais que você Abraça ou mata ao se alimentar voltam como criaturas famintas."],
  ["Peão de Dívida", "Um vampiro de alto Status cobra favores de você. Recusar pode levar à expulsão ou à Caçada de Sangue."],
  ["Presságio Ambulante", "Premonições na região apontam você como fonte de desgraça e atraem a atenção de supersticiosos."],
  ["Marcado por Palavras", "Textos antigos em sua pele atraem quem deseja usar ou destruir esse conhecimento."],
  ["Temperamento Selvagem", "Sua Besta exige testes de frenesi pelas mesmas regras dos vampiros de sangue pleno."],
  ["Marcado pela Camarilla", "Uma marca permanente permite que a Camarilla identifique e vigie você."],
  ["Maldição de Clã (Sangue-Ralo)", "Você herda uma fraqueza de clã do seu senhor, com Gravidade 1."],
  ["Fragilidade Mortal", "Você se cura como um mortal e não pode usar o Sangue para fechar feridas."],
  ["Rejeitado pelos Anarquistas", "Os Anarquistas locais evitam você e podem entregá-lo à Camarilla."],
  ["Dependência de Vitae", "Sacie 1 de Fome com sangue vampírico por semana ou perca acesso a Disciplinas e Alquimia."],
  ["Camaradas Anarquistas", "Uma coterie de Anarquistas apoia você como um Mawla de 1 ponto."],
  ["Contato na Camarilla", "Um recrutador oferece a chance de um Abraço completo em troca de informações sobre sua coterie."],
  ["Sangue Encadeante", "Você pode formar Laços de Sangue e Abraçar mortais. Seus descendentes também serão Sangues-Ralos."],
  ["Bebedor Diurno", "Sob o sol, sua Saúde cai à metade e você perde os poderes vampíricos enquanto durar a exposição."],
  ["Alquimista de Sangue-Ralo", "Comece com 1 ponto de Alquimia de Sangue-Ralo e uma fórmula."],
  ["Resiliência Vampírica", "Você sofre dano como um vampiro comum. Cortes e perfurações simples causam dano superficial."],
]);
