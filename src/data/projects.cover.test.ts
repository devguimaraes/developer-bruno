import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { homeCases } from "./projects";

describe("imagens de compartilhamento dos cases", () => {
  // A capa é SVG e rede social não lê SVG: o og:image é o quadro final exportado em 1200 × 630
  // (scripts/export-cover-og.mjs).
  it.each(homeCases.map(project => [project.slug, project] as const))(
    "ogImage de %s existe em public/ e mede 1200 × 630",
    async (_slug, project) => {
      const meta = await sharp(path.join(process.cwd(), "public", project.ogImage)).metadata();
      expect({ width: meta.width, height: meta.height }).toEqual({ width: 1200, height: 630 });
    }
  );
});
