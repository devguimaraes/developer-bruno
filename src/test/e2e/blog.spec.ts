import { expect, test } from "@playwright/test";
import { waitForHydration } from "./ready";

test.describe("Fluxo do Blog", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/blog");
  });

  test("Deve listar os posts do blog e permitir navegação para um post específico", async ({
    page,
  }) => {
    // O h1 da página de blog é "Blog" (i18n blog.heading)
    await expect(page.locator("h1").first()).toHaveText("Blog");

    // Cada post da lista tem um link no título (h2 no destaque, h3 nas outras), com href /blog/{slug}
    const blogCards = page.locator("main :is(h2, h3) > a[href^='/blog/']");
    await blogCards.first().waitFor({ state: "visible", timeout: 15000 });
    await expect(blogCards.first()).toBeVisible();

    const initialCount = await blogCards.count();
    expect(initialCount).toBeGreaterThan(0);

    // Pega o título do primeiro post para comparar depois
    const firstPostTitle = await blogCards.first().textContent();

    const postHref = await blogCards.first().getAttribute("href");
    expect(postHref).toMatch(/^\/blog\/.+/);
    if (!postHref) {
      throw new Error("O link do post nao foi encontrado");
    }
    await page.goto(postHref);

    // Verifica se a URL mudou para o slug do post
    await expect(page).toHaveURL(/.*blog\/.+/);

    // Verifica se o título do post na página interna corresponde ao da lista
    if (firstPostTitle) {
      await expect(page.locator("h1").first()).toContainText(firstPostTitle.trim());
    }

    // Verifica presença de metatags de SEO para o post
    const canonical = await page.getAttribute('link[rel="canonical"]', "href");
    expect(canonical).toContain("/blog/");
  });

  test("Deve permitir voltar da página do post para a listagem", async ({ page }) => {
    // A primeira visita cobre a página com a tela de carregamento. O clique só vale depois dela.
    await waitForHydration(page);

    const blogCard = page.locator("main a[href^='/blog/']").first();
    await blogCard.click();
    await expect(page).toHaveURL(/\/blog\/.+/);

    // No computador o link é "Blog". No celular, "Voltar para o blog".
    const backButton = page
      .locator("main")
      .getByRole("link", { name: /^(Blog|Voltar para o blog|Back to the blog)$/i });
    await backButton.click();

    await expect(page).toHaveURL(/\/blog\/?$/);
  });

  test("Deve exibir erro 404 para posts inexistentes", async ({ page }) => {
    await page.goto("/blog/post-que-nao-existe");
    // Usa first() para evitar strict mode (há múltiplos elementos com "404")
    await expect(page.getByText(/404/i).first()).toBeVisible();
  });

  test.describe("no celular", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("Deve recolher o trilho ao rolar para baixo no post e revelar ao subir", async ({
      page,
    }) => {
      const postHref = await page.locator("main a[href^='/blog/']").first().getAttribute("href");
      if (!postHref) throw new Error("Post não encontrado");
      await page.goto(postHref);
      await waitForHydration(page);

      const dock = page.locator(".g-dock");
      await expect(dock).not.toHaveAttribute("data-hidden", "true");

      await page.evaluate(() => window.scrollTo(0, 600));
      await expect(dock).toHaveAttribute("data-hidden", "true");

      await page.evaluate(() => window.scrollBy(0, -160));
      await expect(dock).not.toHaveAttribute("data-hidden", "true");
    });
  });
});
