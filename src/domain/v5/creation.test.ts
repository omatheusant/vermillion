import { describe, expect, it } from "vitest";
import guide from "./guide.json";
import { clans, rituals, powers, ceremonies, type Power } from "./catalog";
import { DISCIPLINE_IDS, SKILL_IDS } from "./types";
import { eligible, huntEffects, predators, restriction, specKey, type Hunt } from "./predators";
import { blank, calendar, creationSchema, legalSequence, resolveCreation, specialties } from "./creation";

function hunt(type: string, answers: Record<string,string> = {}): Hunt {
  const p = predators.find(p => p.id === type)!;
  return { type, discipline: eligible(p,"brujah")[0], specialty: specKey(p.specs[0],0), answers };
}

describe("Catálogos do Abraço", () => {
  it("liga cada opção da ficha à página e ao texto do guia", () => {
    const ids = [
      ...DISCIPLINE_IDS.filter(id => id !== "thin_blood_alchemy"),
      ...[...powers, ...rituals, ...ceremonies, ...predators].map(item => item.id),
    ];
    expect(Object.keys(guide).sort()).toEqual(ids.sort());
    for (const item of Object.values(guide)) {
      expect(item.page).toBeGreaterThanOrEqual(14);
      expect(item.page).toBeLessThanOrEqual(149);
      expect(item.description.length).toBeGreaterThan(15);
    }
    for (const p of powers) expect(guide[p.id as keyof typeof guide]).toHaveProperty("cost");
    for (const p of predators) expect(guide[p.id as keyof typeof guide]).toHaveProperty("hunt");
    expect(guide["protean-2-2"].page).toBe(88);
    expect(guide.scene_queen.term).toBe("Scene Queen");
  });

  it("mantém os identificadores dos poderes traduzidos e os nomes de busca", () => {
    expect(powers.find(p => p.id === "presence-1-3")).toMatchObject({
      name: "Olhos da Serpente", alias: "Eyes of the Serpent",
    });
    expect(predators.find(p => p.id === "scene_queen")?.name).toBe("Rainha da Cena");
  });
  it("valida os trios, níveis, opções, dependências e IDs", () => {
    expect(Object.keys(clans)).toHaveLength(14);
    expect(clans.tzimisce).toEqual(["animalism","dominate","protean"]);
    for (const trio of Object.values(clans)) {
      expect(new Set(trio).size).toBe(3);
      for (const id of trio) expect(DISCIPLINE_IDS).toContain(id);
    }
    for (const id of DISCIPLINE_IDS.filter(id => id !== "thin_blood_alchemy"))
      expect(new Set(powers.filter(p => p.discipline === id).map(p => p.level))).toEqual(new Set([1,2,3,4,5]));
    const index = new Map(powers.map(p => [p.id,p]));
    expect(index.size).toBe(145);
    const visit = (p:Power, path:string[]) => {
      expect(path).not.toContain(p.id);
      if (p.minimum) expect(DISCIPLINE_IDS).toContain(p.minimum[0]);
      for (const id of p.prior?.flat() ?? []) {
        expect(index.has(id)).toBe(true);
        visit(index.get(id)!,[...path,p.id]);
      }
    };
    for (const p of powers) visit(p,[]);
    for (const c of ceremonies) expect(index.get(c.requires)?.discipline).toBe("oblivion");
    expect(new Set(predators.map(p => p.id)).size).toBe(16);
    for (const p of predators) {
      expect(eligible(p,"brujah").length).toBeGreaterThan(0);
      for (const id of p.disciplines) expect(DISCIPLINE_IDS).toContain(id);
      for (const [skill] of p.specs) expect(SKILL_IDS).toContain(skill);
      expect(creationSchema.safeParse({...blank,hunt:hunt(p.id)}).success).toBe(true);
    }
  });

  it("datas sem fuso, aniversário, data de cenário e declaração", () => {
    expect(calendar("1998-11-20","2020-11-19","").age).toBe(21);
    expect(calendar("1998-11-20","2020-11-20","").age).toBe(22);
    expect(calendar("1998-11-20","2020-11-20","21").error).toBeTruthy();
    expect(calendar("1998-11-20","1997-01-01","").error).toBeTruthy();
    expect(calendar("2020-02-30","","").error).toBeTruthy();
    expect(calendar("","2026-05-02","","2026-05-01").error).toBeTruthy();
    expect(calendar("","","42").age).toBeNull();
  });

  it("valida aquisição independentemente da ordem da lista", () => {
    const path = (...ids:string[]) => legalSequence(ids.map(id => powers.find(p => p.id === id)!));
    expect(path("protean-1-2","protean-1-1")).toBe(true);
    expect(path("protean-2-1","protean-1-1")).toBe(true);
    expect(path("protean-2-1","protean-2-2")).toBe(false);
    expect(path("protean-1-1","protean-3-1","protean-3-2")).toBe(false);
    expect(path("protean-1-1","protean-1-1")).toBe(false);
  });

  it("Kayn só libera Vicissitude quando há Dominação 2", () => {
    const base = [{ disciplineId:"protean",value:2 },{ disciplineId:"dominate",value:1 }] as const;
    const h = hunt("scene_queen",{scene:"clubes de darkwave de Camden",who:"Iris",relation:"DJ",flaw:"0"});
    const choices = {...blank,hunt:h,powers:["protean-2-2","protean-1-2","dominate-1-1","dominate-1-2"]};
    const resolve = () => resolveCreation(choices,[...base],"tzimisce",1);
    expect(resolve().issues).toEqual([]);
    expect(resolve().bonus.specialty?.label).toBe(h.answers.scene);
    h.answers.flaw="1";
    expect(resolve().issues.join()).toContain("subcultura");
    h.answers.excluded="punk";
    expect(resolve().issues).toEqual([]);
    h.discipline="potence";
    expect(resolve().issues.join()).toContain("Dominação 2");
  });

  it("separa gratuidade, habilidade zerada, predador e XP", () => {
    const bonus = huntEffects(hunt("sandman"),"brujah",1).specialty;
    const result = specialties([{ skillId:"academics",value:2 },{skillId:"craft",value:1}],[],bonus);
    expect(result.required).toEqual(["academics","craft"]);
    expect(result.issues).toHaveLength(3);
    expect(result.levels.medicine).toBe(1);
    expect(specialties([{skillId:"medicine",value:2}],[],bonus).levels.medicine).toBe(2);
    expect(specialties([{skillId:"medicine",value:2}],[{skillId:"medicine",origin:"free",label:" ANESTÉSICOS "}],bonus).issues.join()).toContain("repetida");
  });

  it("trocas reversíveis, pontos fora do clã e Potência de Sangue", () => {
    const resolve = (type:string) => resolveCreation({...blank,hunt:{...hunt(type),discipline:type==="sandman"?"obfuscate":hunt(type).discipline}},
      [{disciplineId:"celerity",value:2},{disciplineId:"potence",value:1}],"brujah",1,{recursos:2});
    expect(resolve("bagger").bonus.flaws.Inimigo).toBe(2);
    const result = resolve("sandman");
    expect(result.totals.recursos).toBe(3);
    expect(result.bonus.flaws).toEqual({});
    expect(result.levels.obfuscate).toBe(1);
    expect(clans.brujah).not.toContain("obfuscate");
    expect(resolve("bagger").totals.recursos).toBe(2);
    expect(resolve("blood_leech").bonus).toMatchObject({potency:1,humanity:-1});
    expect(resolve("blood_leech").levels.potence).toBe(1);
    expect(resolve("sandman").bonus).toMatchObject({potency:0,humanity:0});
  });

  it("não cria pessoas por ponto e só exige vínculos ativos", () => {
    const check = (id:string,answers:Record<string,string>) => huntEffects(hunt(id,answers),"brujah",1);
    expect(check("montero",{who:"Diana",relation:"guia e amiga"}).issues).toEqual([]);
    expect(check("extortionist",{contacts:"1",contactsOther:"1"}).issues.join()).toContain("faltam 1");
    expect(check("osiris",{enemy:"0",enemyOther:"2",fame:"3"}).fields).not.toHaveProperty("enemyName");
    expect(check("trapdoor",{extra:"2",flaw:"0"}).merits.Refúgio).toBe(2);
    expect(check("trapdoor",{extra:"0",flaw:"1"}).fields).toHaveProperty("relation");
  });

  it("aplica restrições específicas e escolhas extras", () => {
    for (const id of ["bagger","farmer","graverobber"]) expect(restriction(id,"ventrue",1)).toBeTruthy();
    expect(restriction("farmer","gangrel",3)).toBeTruthy();
    expect(restriction("siren","nosferatu",1)).toBeTruthy();
    for (const p of predators.filter(p => ["osiris","bagger"].includes(p.id))) {
      for (const clan of ["tremere","banu_haqim"]) expect(eligible(p,clan)).toContain("blood_sorcery");
      expect(eligible(p,"tzimisce")).not.toContain("blood_sorcery");
    }
    const result = resolveCreation({...blank,powers:["oblivion-1-1"],ceremony:"summon",ritual:"seal"},[],"hecata",1);
    expect(result.available.map(c => c.id)).toEqual(["false_life"]);
    expect(result.issues.join()).toContain("cerimônia");
    expect(result.issues.join()).toContain("Ritual");
    expect(creationSchema.safeParse({...blank,powers:["forjado"]}).success).toBe(false);
  });
});
