import { test, expect, type Page } from "@playwright/test";
import { createE2eUser, promoteToStoryteller, deleteE2eUser, loginAs, type E2eUser } from "./helpers";

/**
 * Jornada crítica completa (Fase F, item 1): criar → preencher as
 * etapas mecânicas → submeter → aprovar (narrador) → publicar (dono) →
 * aparecer na galeria pública para um visitante anônimo.
 */
async function fillDots(page: Page, label: string, times: number) {
  const slider = page.getByRole("slider", { name: label, exact: true });
  await slider.focus();
  for (let i = 0; i < times; i++) {
    await slider.press("ArrowRight");
  }
}

async function startEmbrace(page: Page) {
  await page.goto("/app/personagens/novo");
  await page.getByRole("button", { name: "Começar meu Abraço" }).click();
  await page.waitForURL(/\/editar\/1$/);
}

async function completeIdentity(page: Page, name: string, concept: string) {
  await page.getByLabel("Nome completo").fill(name);
  await page.getByLabel("Conceito", { exact: false }).fill(concept);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL(/\/editar\/2$/);
}

async function completeLineage(page: Page, clanName: string) {
  await page.getByRole("button", { name: `Ir para ${clanName}`, exact: true }).click();
  await page.getByRole("button",{ name: "Escolher este clã · " + clanName }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL(/\/editar\/3$/);
}

async function completeAttributes(page: Page) {
  // 1x4, 3x3, 4x2, 1x1 — todos partem de 1, então somamos os deltas.
  await fillDots(page, "Vigor", 3); // 1 -> 4
  await fillDots(page, "Destreza", 2); // 1 -> 3
  await fillDots(page, "Carisma", 2); // 1 -> 3
  await fillDots(page, "Autocontrole", 2); // 1 -> 3
  await fillDots(page, "Força", 1); // 1 -> 2
  await fillDots(page, "Manipulação", 1); // 1 -> 2
  await fillDots(page, "Inteligência", 1); // 1 -> 2
  await fillDots(page, "Raciocínio", 1); // 1 -> 2
  // Determinação fica em 1.
  await expect(page.getByText("Distribuição válida.")).toBeVisible();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL(/\/editar\/4$/);
}

async function completeSkills(page: Page) {
  // Preset Generalista (padrão) — 1x3, 8x2, 10x1, todos partem de 0.
  await fillDots(page, "Atletismo", 3);
  for (const skill of ["Briga", "Ofícios", "Condução", "Armas de Fogo", "Ladroagem", "Armas Brancas", "Furtividade", "Sobrevivência"]) {
    await fillDots(page, skill, 2);
  }
  for (const skill of [
    "Empatia com Animais",
    "Etiqueta",
    "Sagacidade",
    "Intimidação",
    "Liderança",
    "Performance",
    "Persuasão",
    "Manha",
    "Subterfúgio",
    "Erudição",
  ]) {
    await fillDots(page, skill, 1);
  }
  for (const skill of ["Ofícios","Performance","Erudição"]) {
    await page.getByLabel(skill + " · gratuita obrigatória").fill("Arte vampírica");
  }
  await page.getByRole("button",{ name:"Adicionar gratuita" }).click();
  await page.getByRole("textbox",{ name:"Especialização",exact:true }).fill("Corrida");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL(/\/editar\/5$/);
}

async function completeDisciplines(page: Page, disciplineLabels: [string, string]) {
  const primary = page.getByRole("heading", { name: /Disciplina principal/ }).locator("..");
  const secondary = page.getByRole("heading", { name: /Disciplina secundária/ }).locator("..");
  await primary.getByRole("button", { name: disciplineLabels[0] }).click();
  await secondary.getByRole("button", { name: disciplineLabels[1] }).click();
  await page.getByLabel("Conhecer os métodos").selectOption("newborn");
  await page.getByRole("button",{name:"Confirmar método"}).click();
  for (const name of ["Graça Felina","Reflexos Rápidos","Fascínio"]) {
    await page.getByRole("checkbox",{name:new RegExp(name)}).check();
  }
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL(/\/editar\/6$/);
}

async function completeAdvantages(page: Page) {
  for (const name of ["Invinculável","Biblioteca","Luxo","Desprezado"]) {
    await page.getByRole("button",{ name:new RegExp("^"+name) }).click();
  }
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL(/\/editar\/7$/);
}

async function completeHumanity(page: Page) {
  await page.getByRole("button", { name: "Adicionar Convicção" }).click();
  await page.getByLabel("Convicção 1").fill("Nunca machucar inocentes");
  await page.getByLabel("Pilar (nome)").fill("Sua irmã mortal");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL(/\/editar\/8$/);
}

async function completeStory(page: Page) {
  await page.locator("#humanHistory").fill("SEGREDO-PRIVADO-7492");
  await page.locator("#publicStory").fill("Colecionadora de retratos");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL(/\/editar\/9$/);
}

test.describe("Jornadas críticas", () => {
  let player: E2eUser;
  let narrator: E2eUser;

  test.beforeAll(async () => {
    player = await createE2eUser("e2e-player");
    narrator = await createE2eUser("e2e-narrator");
    await promoteToStoryteller(narrator.id);
  });

  test.afterAll(async () => {
    await Promise.all([deleteE2eUser(player.id), deleteE2eUser(narrator.id)]);
  });

  test("criar → submeter → aprovar → publicar → visível na galeria", async ({ page, browser }) => {
    await loginAs(page, player);
    await startEmbrace(page);
    const characterId = new URL(page.url()).pathname.split("/")[3];
    expect(characterId).toBeTruthy();
    await completeIdentity(page, "Lucrécia Valmont", "Curadora de galeria obcecada pela beleza que não envelhece");
    await completeLineage(page, "Toreador");
    await completeAttributes(page);
    await completeSkills(page);
    await completeDisciplines(page, ["Rapidez", "Presença"]);
    await completeAdvantages(page);
    await completeHumanity(page);
    await completeStory(page);

    await expect(page.getByText("Tudo pronto. Nenhuma pendência encontrada.")).toBeVisible();
    await page.getByRole("button", { name: "Enviar para aprovação" }).click();
    await page.waitForURL(`**/app/personagens/${characterId}`);
    await expect(page.getByRole("heading", { name: "Lucrécia Valmont" })).toBeVisible();

    // Narrador aprova numa sessão separada.
    const narratorContext = await browser.newContext();
    const narratorPage = await narratorContext.newPage();
    await loginAs(narratorPage, narrator);
    await narratorPage.goto("/app/conselho/fila");
    await narratorPage.locator(`a[href="/app/conselho/${characterId}"]`).click();
    await narratorPage.getByRole("button", { name: "Aprovar" }).click();
    await expect(narratorPage.getByRole("list").getByText("Aprovado")).toBeVisible();
    await narratorContext.close();

    // Aprovação já publica (decisão de 2026-12-14) — dono só vê o link público.
    await page.goto("/app/personagens");
    await page.waitForURL(`**/app/personagens/${characterId}`);
    await expect(page.getByRole("button", { name: "Publicar" })).toHaveCount(0);
    await expect(page.getByText(/Público em/)).toBeVisible();

    const publicPath = await page.getByText(/^\/codice\/condenados\//).innerText();
    expect(publicPath).toMatch(/^\/codice\/condenados\/.+/);

    // Visitante anônimo enxerga na galeria pública.
    const visitorContext = await browser.newContext();
    const visitorPage = await visitorContext.newPage();
    await visitorPage.goto("/codice/condenados");
    const card = visitorPage.locator(`a[href="${publicPath}"]`);
    await expect(card).toContainText("Lucrécia Valmont");
    await card.click();
    await expect(visitorPage.getByText("Curadora de galeria obcecada")).toBeVisible();
    expect(await visitorPage.content()).not.toContain("SEGREDO-PRIVADO-7492");
    expect(await visitorPage.content()).not.toContain("Colecionadora de retratos");
    await visitorContext.close();
  });
});
