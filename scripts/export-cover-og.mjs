#!/usr/bin/env node

/**
 * Exporta o quadro final de cada capa de case (ProjectCover, #141) como imagem de compartilhamento:
 * public/capas/og-<slug>.webp, 1200 × 630. Rede social não lê SVG, então o og:image é este arquivo.
 *
 * Precisa do site no ar (bun run dev ou bun run preview). Rodar de novo quando uma capa mudar.
 * Usage: node scripts/export-cover-og.mjs [base-url]   (padrão: http://127.0.0.1:4321)
 *
 * Em 1200 × 630 (1,9) o recorte em slice passaria da área segura da capa (1,0 a 1,7) e cortaria
 * o Giro: a exportação mostra o quadro inteiro (meet), com faixas da superfície nos lados.
 */

import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");
const base = process.argv[2] ?? "http://127.0.0.1:4321";

const SLUGS = [
  "estudio-entre",
  "agencia-multi-br",
  "atlas-marine-solutions",
  "movies-bremen",
  "danila-rizo-palmieri",
];

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  // Sem cenas a capa fica no quadro final e sem transição.
  reducedMotion: "reduce",
});
// Sem a tela de carregamento da primeira visita.
await context.addInitScript(() => sessionStorage.setItem("giro:loaded", "1"));
const page = await context.newPage();

for (const slug of SLUGS) {
  await page.goto(`${base}/projetos/${slug}/`, { waitUntil: "networkidle" });
  await page.addStyleTag({
    content: `.case-hero__photo{position:fixed;inset:0 auto auto 0;z-index:2147483647;width:1200px;height:630px;aspect-ratio:auto;margin:0;border-radius:0}`,
  });
  await page.evaluate(() => {
    document
      .querySelector(".case-hero__photo .capa")
      ?.setAttribute("preserveAspectRatio", "xMidYMid meet");
    return document.fonts.ready;
  });
  // As camadas paradas e as fotos entram por <image>, que não avisa quando carrega.
  await page.waitForTimeout(800);
  const png = await page.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } });
  const out = resolve(rootDir, `public/capas/og-${slug}.webp`);
  const info = await sharp(png).webp({ quality: 86 }).toFile(out);
  console.log(`og-${slug}.webp`, `${Math.round(info.size / 1024)} KB`);
}

await browser.close();
