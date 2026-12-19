// Dados fictícios compartilhados pelos seeds e pela preparação dos testes E2E.
export async function fixtureStep(admin, draft, version, step, input = {}) {
  const { data, error } = await admin.rpc("commit_character_creation", {
    p_character_id: draft.id, p_owner: draft.owner_id, p_version: version, p_step: step, p_input: input,
  });
  if (error) throw new Error("Falha na etapa " + step + ": " + error.message);
  return data;
}

export async function fixtureTraits(admin, draft, version, primary, secondary) {
  const skills = [
    ["persuasion",3], ["insight",2], ["etiquette",2], ["academics",2], ["investigation",2],
    ["stealth",2], ["subterfuge",2], ["awareness",2], ["athletics",2], ["brawl",1],
    ["drive",1], ["firearms",1], ["larceny",1], ["melee",1], ["survival",1], ["craft",1],
    ["animal_ken",1], ["intimidation",1], ["leadership",1],
  ].map(([skillId,value]) => ({ skillId,value }));
  const next = await fixtureStep(admin,draft,version,4,{
    preset:"generalist",skills,
    specs:[
      {skillId:"craft",label:"Pintura",origin:"skill"},
      {skillId:"academics",label:"História",origin:"skill"},
      {skillId:"persuasion",label:"Negociação",origin:"free"},
    ],
  });
  return fixtureStep(admin,draft,next,5,{
    picks:[{disciplineId:primary,value:2},{disciplineId:secondary,value:1}],
    choices:{
      hunt:{type:"newborn",specialty:"",discipline:"",answers:{}},saved:{},ritual:"",ceremony:"",
      powers:[primary+"-1-1",primary+"-1-2",secondary+"-1-1"],
    },
  });
}

export const fixtureAdvantages = {
  p_merits: [
    {kind:"background",custom_label:"Recursos",dots:4,source:"base_budget"},
    {kind:"background",custom_label:"Refúgio",dots:3,source:"base_budget"},
  ],
  p_flaws: [{custom_label:"Desprezado",dots:2,source:"base_budget"}],
};
