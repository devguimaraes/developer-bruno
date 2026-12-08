import { expect, type Page, test } from "@playwright/test";
import { waitForHydration } from "./ready";

// Post com capa, resumo e notas de rodapé: cobre a hero dividida e a leitura do desenho A · Pauta.
const POST = "/blog/vercel-lovable-incidentes-seguranca-abril-2026";

/** font-size de um parágrafo do meio do texto (o primeiro é 3 px maior). */
function bodyFontSize(page: Page) {
  return page
    .locator("[data-markdown-content] p")
    .nth(3)
    .evaluate(element => getComputedStyle(element).fontSize);
}

test.describe("Página do post (A · Pauta)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  // Cada teste ganha um contexto novo, com localStorage vazio: o A− / A+ começa do padrão.
  test.beforeEach(async ({ page }) => {
    await page.goto(POST);
    await waitForHydration(page);
  });

  test("Deve abrir com a hero dividida e a capa do post", async ({ page }) => {
    const hero = page.locator(".post-hero");
    await expect(hero.getByRole("heading", { level: 1 })).toContainText("Vercel + Lovable");
    await expect(
      hero.getByRole("img", { name: "Linha do tempo dos incidentes de abril de 2026" })
    ).toBeVisible();
    await expect(hero.locator("figcaption")).toHaveText(
      "Linha do tempo dos incidentes de abril de 2026"
    );

    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflows).toBe(false);
  });

  test("Deve mostrar o resumo em 30 segundos e a lista de fontes", async ({ page }) => {
    const summary = page.getByRole("complementary", { name: "// em 30 segundos" });
    await expect(summary).toBeVisible();
    await expect(summary.getByRole("listitem")).toHaveCount(3);

    // O rótulo "// fontes" vem de um ::before: a conferência é nas notas e na borda.
    const sources = page.locator("[data-markdown-content] section[data-footnotes]");
    await sources.scrollIntoViewIfNeeded();
    await expect(sources.locator("li").first()).toBeVisible();
    expect(await sources.locator("li").count()).toBeGreaterThan(0);
    const label = await sources.evaluate(element => getComputedStyle(element, "::before").content);
    expect(label).toContain("// fontes");
  });

  test("Deve aumentar e diminuir o corpo do texto com A+ e A−", async ({ page }) => {
    await expect.poll(() => bodyFontSize(page)).toBe("19px");

    const bigger = page.getByRole("button", { name: "Aumentar o texto" });
    await bigger.click();
    await expect.poll(() => bodyFontSize(page)).toBe("21px");
    await expect(bigger).toBeDisabled();

    await page.getByRole("button", { name: "Diminuir o texto" }).click();
    await page.getByRole("button", { name: "Diminuir o texto" }).click();
    await expect.poll(() => bodyFontSize(page)).toBe("17px");

    // A escolha volta na próxima visita.
    await page.reload();
    await waitForHydration(page);
    await expect.poll(() => bodyFontSize(page)).toBe("17px");
  });
});
