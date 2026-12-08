import { describe, expect, it } from "vitest";
import {
  DOCK_ITEMS,
  chapterToDockIndex,
  dockIndexFor,
  dockToneFor,
  routeToDockIndex,
  shouldHideDockForReading,
} from "./dock-map";

describe("DOCK_ITEMS", () => {
  it("são quatro destinos, dois de cada lado do Giro: Início, Sobre, Projetos, Blog", () => {
    expect(DOCK_ITEMS.map(item => item.id)).toEqual(["home", "about", "projects", "blog"]);
  });

  it("apontam para a home, Sobre, Projetos e Blog", () => {
    const hrefs = Object.fromEntries(DOCK_ITEMS.map(item => [item.id, item.href]));
    expect(hrefs).toMatchObject({
      home: "/",
      about: "/sobre",
      projects: "/#projetos",
      blog: "/blog",
    });
  });
});

describe("chapterToDockIndex", () => {
  it("mapeia cada capítulo da home para o seu ícone", () => {
    expect(chapterToDockIndex("hero")).toBe(0);
    expect(chapterToDockIndex("servicos")).toBe(0);
    expect(chapterToDockIndex("sobre")).toBe(1);
    expect(chapterToDockIndex("projetos")).toBe(2);
    expect(chapterToDockIndex("processo")).toBe(2);
    expect(chapterToDockIndex("blog")).toBe(3);
  });

  it("contato e fim não acendem aba lateral (Contato fica no menu do Giro)", () => {
    expect(chapterToDockIndex("contato")).toBeNull();
    expect(chapterToDockIndex("fim")).toBeNull();
  });

  it("capítulo desconhecido fica em Início", () => {
    expect(chapterToDockIndex("nao-existe")).toBe(0);
  });
});

describe("routeToDockIndex", () => {
  it("os cases acendem Projetos e o blog acende Blog", () => {
    expect(routeToDockIndex("/projetos/atlas")).toBe(2);
    expect(routeToDockIndex("/blog")).toBe(3);
    expect(routeToDockIndex("/blog/meu-post")).toBe(3);
  });

  it("a página Sobre acende Sobre, em tinta por ser página de papel", () => {
    expect(routeToDockIndex("/sobre")).toBe(1);
    expect(routeToDockIndex("/sobre/")).toBe(1);
    expect(dockToneFor("/sobre", null)).toBe("dark");
  });

  it("Sobre e Blog abrem a própria página a partir da home", () => {
    expect(DOCK_ITEMS.filter(item => item.opensPage).map(item => item.id)).toEqual([
      "about",
      "blog",
    ]);
  });

  it("a home, Scripts e 404 não têm aba lateral própria", () => {
    expect(routeToDockIndex("/")).toBeNull();
    expect(routeToDockIndex("/scripts")).toBeNull();
    expect(routeToDockIndex("/404")).toBeNull();
  });
});

describe("dockIndexFor", () => {
  it("na home segue o capítulo, e sem capítulo é o hero", () => {
    expect(dockIndexFor("/", "sobre")).toBe(1);
    expect(dockIndexFor("/", null)).toBe(0);
  });

  it("fora da home a rota vale e o capítulo é ignorado", () => {
    expect(dockIndexFor("/blog/post", "projetos")).toBe(3);
    expect(dockIndexFor("/projetos/atlas", null)).toBe(2);
  });

  it("rota sem ícone não acende nenhum", () => {
    expect(dockIndexFor("/404", null)).toBeNull();
    expect(dockIndexFor("/scripts", null)).toBeNull();
  });
});

describe("dockToneFor", () => {
  it("tinta sobre serviços, projetos e blog, papel nas outras", () => {
    expect(dockToneFor("/", "servicos")).toBe("dark");
    expect(dockToneFor("/", "projetos")).toBe("dark");
    expect(dockToneFor("/", "blog")).toBe("dark");
    expect(dockToneFor("/", null)).toBe("light");
    expect(dockToneFor("/", "processo")).toBe("light");
    expect(dockToneFor("/", "sobre")).toBe("light");
    expect(dockToneFor("/", "contato")).toBe("light");
    expect(dockToneFor("/", "fim")).toBe("light");
  });

  it("o blog, scripts e os cases são de papel, então o trilho é de tinta", () => {
    expect(dockToneFor("/blog/post", null)).toBe("dark");
    expect(dockToneFor("/scripts", null)).toBe("dark");
    expect(dockToneFor("/scripts/limpeza-windows-11", null)).toBe("dark");
    expect(dockToneFor("/projetos/atlas", null)).toBe("dark");
  });

  it("o 404 é azul, então o trilho é de papel", () => {
    expect(dockToneFor("/404", null)).toBe("light");
  });
});

describe("shouldHideDockForReading", () => {
  const base = {
    isReadingArticle: true,
    menuOpen: false,
    scrollY: 320,
    accumulatedDelta: 0,
    progress: 40,
    currentlyHidden: false,
  };

  it("nunca esconde fora de artigos nem quando o menu está aberto", () => {
    expect(
      shouldHideDockForReading({ ...base, isReadingArticle: false, accumulatedDelta: 50 })
    ).toBe(false);
    expect(shouldHideDockForReading({ ...base, menuOpen: true, accumulatedDelta: 50 })).toBe(false);
  });

  it("mantém visível perto do topo ou no fim do artigo", () => {
    expect(shouldHideDockForReading({ ...base, scrollY: 40, accumulatedDelta: 50 })).toBe(false);
    expect(shouldHideDockForReading({ ...base, progress: 98, accumulatedDelta: 50 })).toBe(false);
  });

  it("esconde ao rolar para baixo acima do limiar e reaparece ao subir", () => {
    expect(shouldHideDockForReading({ ...base, accumulatedDelta: 20 })).toBe(true);
    expect(
      shouldHideDockForReading({ ...base, currentlyHidden: true, accumulatedDelta: -12 })
    ).toBe(false);
  });

  it("ignora pequenos tremores mantendo o estado atual", () => {
    expect(shouldHideDockForReading({ ...base, currentlyHidden: false, accumulatedDelta: 6 })).toBe(
      false
    );
    expect(shouldHideDockForReading({ ...base, currentlyHidden: true, accumulatedDelta: -4 })).toBe(
      true
    );
  });
});
