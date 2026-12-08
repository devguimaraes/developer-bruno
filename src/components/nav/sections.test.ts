import { describe, it, expect } from "vitest";
import {
  HOME_SECTIONS,
  SECTION_IDS,
  TABS,
  islandIconFor,
  islandLabel,
  routeSectionId,
  sectionHref,
  tabForLocation,
} from "./sections";

describe("HOME_SECTIONS", () => {
  it("lista as seções da home e rotas de menu na ordem esperada", () => {
    expect(SECTION_IDS).toEqual([
      "servicos",
      "processo",
      "sobre",
      "projetos",
      "blog",
      "scripts",
      "contato",
    ]);
  });

  it("o menu principal leva as cinco entradas na ordem definida", () => {
    const inMenu = HOME_SECTIONS.filter(section => section.inMenu).map(section => section.id);
    expect(inMenu).toEqual(["sobre", "projetos", "blog", "scripts", "contato"]);
  });
});

describe("sectionHref", () => {
  it("Sobre, Blog e Scripts têm páginas próprias e as outras seções levam ao capítulo na home", () => {
    const hrefs = Object.fromEntries(
      HOME_SECTIONS.map(section => [section.id, sectionHref(section)])
    );
    expect(hrefs).toMatchObject({
      sobre: "/sobre",
      projetos: "/#projetos",
      blog: "/blog",
      scripts: "/scripts",
      contato: "/#contato",
    });
  });
});

describe("routeSectionId", () => {
  it("as páginas Sobre, Blog e Scripts representam suas seções", () => {
    expect(routeSectionId("/sobre")).toBe("sobre");
    expect(routeSectionId("/sobre/")).toBe("sobre");
    expect(routeSectionId("/blog")).toBe("blog");
    expect(routeSectionId("/blog/")).toBe("blog");
    expect(routeSectionId("/blog/meu-post")).toBe("blog");
    expect(routeSectionId("/scripts")).toBe("scripts");
    expect(routeSectionId("/scripts/")).toBe("scripts");
    expect(routeSectionId("/scripts/limpeza-windows-11")).toBe("scripts");
  });

  it("as outras rotas não representam seção", () => {
    expect(routeSectionId("/")).toBeNull();
    expect(routeSectionId("/projetos/atlas")).toBeNull();
    expect(routeSectionId("/sobre-nos")).toBeNull();
    expect(routeSectionId("/blog-antigo")).toBeNull();
  });
});

describe("islandLabel", () => {
  it("na página Sobre a ilha mostra o rótulo da seção", () => {
    expect(islandLabel("pt", null, "/sobre/")).toBe("// sobre");
    expect(islandLabel("en", null, "/sobre")).toBe("// about");
  });

  it("em Scripts e no detalhe a ilha mostra // scripts", () => {
    expect(islandLabel("pt", null, "/scripts")).toBe("// scripts");
    expect(islandLabel("en", null, "/scripts/limpeza-windows-11")).toBe("// scripts");
  });

  it("no blog e no post a ilha mostra // blog", () => {
    expect(islandLabel("pt", null, "/blog")).toBe("// blog");
    expect(islandLabel("en", null, "/blog/meu-post")).toBe("// blog");
  });
});

describe("islandIconFor", () => {
  it("mapeia cada seção da home para o seu ícone", () => {
    expect(islandIconFor("/", null)).toBe("home");
    expect(islandIconFor("/", "servicos")).toBe("services");
    expect(islandIconFor("/", "projetos")).toBe("projects");
    expect(islandIconFor("/", "processo")).toBe("services");
    expect(islandIconFor("/", "sobre")).toBe("about");
    expect(islandIconFor("/", "blog")).toBe("blog");
    expect(islandIconFor("/", "contato")).toBe("contact");
  });

  it("mapeia as rotas próprias fora da home e devolve null onde não há ícone", () => {
    expect(islandIconFor("/sobre", null)).toBe("about");
    expect(islandIconFor("/projetos/atlas", null)).toBe("projects");
    expect(islandIconFor("/blog", null)).toBe("blog");
    expect(islandIconFor("/blog/meu-post", null)).toBe("blog");
    expect(islandIconFor("/scripts", null)).toBe("scripts");
    expect(islandIconFor("/scripts/windows-11-cleanup", null)).toBe("scripts");
    expect(islandIconFor("/404", null)).toBeNull();
  });
});

describe("TABS", () => {
  it("são Início, Projetos, Blog e Contato, nessa ordem", () => {
    expect(TABS.map(tab => tab.href)).toEqual(["/", "/#projetos", "/blog", "/#contato"]);
  });
});

describe("tabForLocation", () => {
  it("no topo da home, a aba é Início", () => {
    expect(tabForLocation("/", null)).toBe("home");
  });

  // Regressão: com serviços no scroll spy, nenhuma aba acendia logo depois do hero.
  it("em serviços, logo depois do hero, a aba continua Início", () => {
    expect(tabForLocation("/", "servicos")).toBe("home");
  });

  it("nas seções com aba, a aba segue a seção", () => {
    expect(tabForLocation("/", "projetos")).toBe("projects");
    expect(tabForLocation("/", "blog")).toBe("blog");
    expect(tabForLocation("/", "contato")).toBe("contact");
  });

  it("processo e sobre não têm aba", () => {
    expect(tabForLocation("/", "processo")).toBeNull();
    expect(tabForLocation("/", "sobre")).toBeNull();
  });

  it("a rota do blog e do case vale mesmo sem seção", () => {
    expect(tabForLocation("/blog/", null)).toBe("blog");
    expect(tabForLocation("/blog/meu-post", null)).toBe("blog");
    expect(tabForLocation("/projetos/atlas", null)).toBe("projects");
  });

  it("outras páginas não acendem aba", () => {
    expect(tabForLocation("/404", null)).toBeNull();
  });
});
