import { expect, test } from "@playwright/test";
import { waitForHydration } from "./ready";

test.describe("Lista do blog (A · Pauta)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/blog");
    await waitForHydration(page);
  });

  test("mostra o cabeçalho, o destaque com capa e as últimas", async ({ page }) => {
    await expect(page.locator("h1").first()).toHaveText("Blog");
    await expect(page.locator(".blog-page__summary")).toContainText(/\d+ posts · atualizado em/);

    const feature = page.getByRole("region", { name: "Destaque" });
    await expect(feature).toBeVisible();
    await expect(feature.getByRole("heading", { level: 2 })).toBeVisible();
    await expect(feature.locator('.b-cover[data-variant="feature"]')).toBeVisible();

    await expect(page.getByRole("complementary").getByText("// últimas")).toBeVisible();
    await expect(page.locator(".blog-latest__item").first()).toBeVisible();
  });

  test("o título do destaque leva ao post", async ({ page }) => {
    const title = page.getByRole("region", { name: "Destaque" }).getByRole("heading", { level: 2 });
    const link = title.getByRole("link");
    expect(await link.getAttribute("href")).toMatch(/^\/blog\/.+/);

    await link.click();
    await expect(page).toHaveURL(/\/blog\/.+/);
  });

  test("escolher uma categoria troca a lista e esconde o destaque", async ({ page }) => {
    const chips = page.locator(".blog-page__filters .g-chip");
    await expect(chips.first()).toHaveAttribute("aria-pressed", "true");

    await chips.nth(1).click();

    await expect(chips.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("region", { name: "Destaque" })).toHaveCount(0);
    await expect(page.getByRole("complementary")).toHaveCount(0);
    await expect(page.locator(".blog-row").first()).toBeVisible();

    await chips.first().click();
    await expect(page.getByRole("region", { name: "Destaque" })).toBeVisible();
  });

  test("no celular a página não rola na horizontal", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
