import { expect, test } from "@playwright/test";
import { waitForHydration } from "./ready";

test.describe("Página Scripts", () => {
  test("Deve abrir /scripts no padrão da Sobre, sem header no topo e sem rolagem horizontal", async ({
    page,
  }) => {
    await page.goto("/scripts");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Scripts");
    await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", /\/scripts\/?$/);
    await expect(page.locator("[data-site-header]")).toHaveCount(0);
    await expect(page.locator(".g-site-footer")).toBeAttached();

    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflows).toBe(false);
  });

  test("Deve trocar para inglês", async ({ page, isMobile }) => {
    await page.goto("/scripts");
    await waitForHydration(page);
    if (isMobile) {
      const footerSwitch = page.locator(".g-site-footer").getByRole("button", { name: "en" });
      await footerSwitch.scrollIntoViewIfNeeded();
      await page.waitForFunction(
        () => !document.querySelector('astro-island[ssr][client="visible"]')
      );
      await footerSwitch.click();
    } else {
      await page.locator("#scroll-island-toggle").click();
      await page.locator("#scroll-island-menu").getByRole("button", { name: "en" }).click();
    }
    await expect(
      page.getByText(
        "Command-line utilities I use day to day. Open source to read, copy or download."
      )
    ).toBeVisible();
  });

  test("Deve manter a grade do topo parada com movimento reduzido", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/scripts");
    await waitForHydration(page);
    const canvas = page.locator(".scripts-page__grid canvas");
    await expect(canvas).toBeAttached();
    const snapshot = () => canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL());
    const before = await snapshot();
    await page.waitForTimeout(600);
    expect(await snapshot()).toBe(before);
  });

  test("Deve chegar em /scripts pelo menu no computador ou pelo rodapé em páginas internas", async ({
    page,
    isMobile,
  }) => {
    if (isMobile) {
      await page.goto("/sobre");
      await waitForHydration(page);
      const footerLink = page.locator(".g-site-footer").getByRole("link", { name: "Scripts" });
      await footerLink.scrollIntoViewIfNeeded();
      await page.waitForFunction(
        () => !document.querySelector('astro-island[ssr][client="visible"]')
      );
      await footerLink.click();
    } else {
      await page.goto("/");
      await waitForHydration(page);
      await page.locator("[data-site-header]").getByRole("link", { name: "Scripts" }).click();
    }

    await expect(page).toHaveURL(/\/scripts\/?$/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Scripts");
    await expect(page.locator("[data-site-header]")).toHaveCount(0);
  });

  test("Deve abrir o detalhe do windows-11-cleanup com instruções e código destacado", async ({
    page,
  }) => {
    await page.goto("/scripts");
    await waitForHydration(page);
    await page.getByRole("link", { name: "windows-11-cleanup" }).click();
    await expect(page).toHaveURL(/\/scripts\/windows-11-cleanup\/?$/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("windows-11-cleanup");
    await expect(page.getByRole("heading", { name: "Como usar (PowerShell)" })).toBeVisible();
    await expect(page.locator(".script-code__lines .line").first()).toBeVisible();

    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflows).toBe(false);
  });
});
