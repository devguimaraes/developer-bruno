import { expect, test } from "@playwright/test";
import { waitForHydration } from "./ready";

const SLUG = "vercel-lovable-incidentes-seguranca-abril-2026";

test.describe("Compartilhar e usar com IA no post", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/blog/${SLUG}`);
    await waitForHydration(page);
  });

  test("os links de compartilhar apontam para os destinos certos", async ({ page }) => {
    const group = page.getByRole("group", { name: /Compartilhar|Share/ }).first();
    const pageUrl = encodeURIComponent(`https://brunoguimaraes.dev/blog/${SLUG}`);

    const targets: [RegExp, RegExp][] = [
      [/WhatsApp/, /^https:\/\/wa\.me\/\?text=/],
      [
        /LinkedIn/,
        new RegExp(`^https://www\\.linkedin\\.com/sharing/share-offsite/\\?url=${pageUrl}`),
      ],
      [/Reddit/, new RegExp(`^https://www\\.reddit\\.com/submit\\?url=${pageUrl}`)],
    ];
    for (const [name, href] of targets) {
      const link = group.getByRole("link", { name });
      await expect(link).toHaveAttribute("href", href);
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noopener/);
    }
    await expect(group.getByRole("link", { name: /no X$|on X$/ })).toHaveAttribute(
      "href",
      /^https:\/\/x\.com\/intent\/post\?text=/
    );
  });

  test("o menu de IA abre, fecha com Esc e devolve o foco ao botão", async ({ page }) => {
    const group = page.getByRole("group", { name: /Compartilhar|Share/ }).first();
    const toggle = group.getByRole("button", { name: /Usar com IA|Use with AI/ });

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const claude = page.getByRole("link", { name: /Abrir no Claude|Open in Claude/ });
    await expect(claude).toBeVisible();
    await expect(claude).toHaveAttribute("href", /^https:\/\/claude\.ai\/new\?q=/);

    await page.keyboard.press("Escape");
    await expect(claude).toBeHidden();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toBeFocused();
  });
});
