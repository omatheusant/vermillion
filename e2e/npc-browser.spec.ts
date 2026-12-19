import { expect, test } from "@playwright/test";

test("a busca preserva o cartão e reinicia a posição do carrossel", async ({ page }) => {
  await page.goto("/codice/npcs");
  const search = page.getByRole("searchbox", { name: "Buscar por nome, cargo ou clã" });
  const reel = page.locator(".npc-reel").filter({ has: page.locator("li[inert]") }).first();
  await expect(reel).toBeVisible();
  const first = reel.locator("li").first();
  const name = await first.locator(".npc-caption > span").first().textContent();
  if (!name) throw new Error("Cartão sem nome");
  const original = await first.locator(".npc-art").evaluateHandle((card) => card);
  await reel.getByRole("button", { name: /Próximo em/ }).click();
  await expect(first).toHaveAttribute("inert", "");
  await search.fill(name);
  await expect(search).toBeFocused();
  await expect(page.getByRole("link", { name, exact: false }).first()).toBeVisible();
  expect(await original.evaluate((card) => card.isConnected && !card.closest("[inert]"))).toBe(true);
});

test("o brilho acompanha a visibilidade e respeita movimento reduzido", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/codice/npcs");
  const card = page.locator(".npc-art").first();
  await card.scrollIntoViewIfNeeded();
  const active = () => card.evaluate((el) =>
    el.getAnimations({ subtree: true }).filter((a) =>
      a instanceof CSSAnimation && a.animationName.startsWith("npc-glint") && a.playState === "running"
    ).length
  );
  await expect.poll(active).toBe(4);
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await expect.poll(active).toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeInViewport();
  await expect.poll(active).toBe(0);
});
