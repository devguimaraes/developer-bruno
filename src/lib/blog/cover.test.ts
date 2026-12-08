import { describe, expect, it } from "vitest";
import { coverTone, coverWord } from "./cover";

describe("coverWord", () => {
  it("prefers the word set in the frontmatter", () => {
    expect(coverWord({ coverWord: "npm", tags: ["Segurança"] })).toBe("npm");
  });

  it("shortens long categories with the abbreviation map", () => {
    expect(coverWord({ tags: ["Arquitetura"] })).toBe("Arq");
  });

  it("keeps short categories as they are", () => {
    expect(coverWord({ tags: ["IA"] })).toBe("IA");
  });

  it("falls back to post when there is no category", () => {
    expect(coverWord({ tags: [] })).toBe("post");
  });
});

describe("coverTone", () => {
  it("gives the same post the same tone everywhere", () => {
    expect(coverTone("css-grid-moderno")).toBe(coverTone("css-grid-moderno"));
  });

  it("spreads posts across the three tones", () => {
    const slugs = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];
    expect(new Set(slugs.map(coverTone))).toEqual(new Set(["tinta", "azul", "nevoa"]));
  });
});
