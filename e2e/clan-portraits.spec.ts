import { expect, test } from "@playwright/test";
import { createE2eUser, deleteE2eUser, loginAs } from "./helpers";

test("o Abraço mostra o retrato publicado e distingue Vicissitude da Disciplina", async ({ page }) => {
  const user = await createE2eUser("e2e-clan");
  try {
    await loginAs(page, user);
    await page.goto("/app/personagens/novo");
    await page.getByRole("button", { name: "Começar meu Abraço" }).click();
    await page.waitForURL(/\/editar\/1$/);
    const edit = page.url().slice(0, -1);
    await page.goto(edit + "2");
    await page.getByRole("button", { name: "Ir para Tzimisce" }).click();
    await expect(page.getByRole("heading", { name: "Tzimisce" })).toBeVisible();
    await page.getByRole("button", {name:/Escolher este clã · Tzimisce/}).click();
    await expect(page.getByText(/Na V5, Vicissitude é um poder de Proteanismo/)).toBeVisible();
    const portrait = page.locator('[style*="tzimisce.jpg"]');
    await expect(portrait).toBeVisible();
    const width = await portrait.evaluate(async (element) => {
      const image = new Image();
      image.src = getComputedStyle(element).backgroundImage.slice(5, -2);
      await image.decode();
      return image.naturalWidth;
    });
    expect(width).toBeGreaterThan(0);
    await page.getByRole("button", { name:"Ir para Brujah" }).click();
    await expect(page.getByText("Clã selecionado · Tzimisce")).toBeVisible();
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.waitForURL(/\/editar\/3$/);
    await page.goBack();
    await page.reload();
    await expect(page.getByText("Clã selecionado · Tzimisce")).toBeVisible();
    await page.goto(edit + "5");
    const primary = page.getByRole("heading", { name: /Disciplina principal/ }).locator("..");
    await primary.getByRole("button", { name: "Metamorfose" }).click();
    const vicissitude = page.getByRole("checkbox",{name:/Nv. 2 · Vicissitude/});
    await expect(vicissitude).toBeDisabled();
    await page.getByRole("heading",{name:/Disciplina secundária/}).locator("..").getByRole("button",{name:"Dominação"}).click();
    await page.getByLabel("Conhecer os métodos").selectOption("scene_queen");
    await page.getByRole("button",{name:"Confirmar método"}).click();
    await page.getByLabel("Disciplina do predador").selectOption("dominate");
    await page.getByRole("checkbox",{name:/Olhos da Besta/}).check();
    await expect(vicissitude).toBeEnabled();
  } finally {
    await deleteE2eUser(user.id);
  }
});
