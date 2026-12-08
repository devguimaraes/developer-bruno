import { expect, test } from "@playwright/test";
import { waitForHydration } from "./ready";

// Capa em GIF é vídeo mudo em loop (#142). Com movimento reduzido ele não toca sozinho.
test.describe("Mídia do blog", () => {
  test("o GIF toca sozinho com movimento normal", async ({ page }) => {
    await page.goto("/dev/midia");
    await waitForHydration(page);
    const gif = page.locator("[data-dev-cover='gif'] video");
    await expect(page.getByRole("button", { name: "Pausar animação" })).toBeVisible();
    expect(await gif.evaluate(video => (video as HTMLVideoElement).paused)).toBe(false);
  });

  test("com movimento reduzido o GIF fica parado e quem lê dá o play", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/dev/midia");
    await waitForHydration(page);
    const play = page.getByRole("button", { name: "Tocar animação" });
    await expect(play).toBeVisible();
    const gif = page.locator("[data-dev-cover='gif'] video");
    expect(await gif.evaluate(video => (video as HTMLVideoElement).paused)).toBe(true);

    await play.click();
    await expect(page.getByRole("button", { name: "Pausar animação" })).toBeVisible();
  });

  test("vídeo que não carrega mostra o erro e o botão de tentar de novo", async ({ page }) => {
    await page.goto("/dev/midia");
    await waitForHydration(page);
    const error = page.locator("[data-dev-cover='error']");
    await error.getByRole("button", { name: "Tocar vídeo" }).click();
    await expect(error.getByText("Não deu para carregar o vídeo.")).toBeVisible();
    await expect(error.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
  });
});
