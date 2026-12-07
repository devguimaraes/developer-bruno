import { describe, expect, it } from "vitest";
import {
  DOCK_ITEMS,
  chapterToDockIndex,
  dockIndexFor,
  dockToneFor,
  routeToDockIndex,
} from "./dock-map";

describe("DOCK_ITEMS", () => {
  it("são seis, três de cada lado do Giro: Início, Sobre, Serviços, Projetos, Blog, Contato", () => {
    expect(DOCK_ITEMS.map(item => item.id)).toEqual([
      "home",
      "about",
      "services",
      "projects",
      "blog",
      "contact",
    ]);
  });

  it("Serviços leva para a home e Sobre para a sua página", () => {
    const hrefs = Object.fromEntries(DOCK_ITEMS.map(item => [item.id, item.href]));
    expect(hrefs).toMatchObject({
      services: "/#servicos",
      about: "/sobre",
      blog: "/blog",
      contact: "/#contato",
    });
  });
});

describe("chapterToDockIndex", () => {
  it("mapeia cada capítulo da home para o seu ícone", () => {
    expect(chapterToDockIndex("hero")).toBe(0);
    expect(chapterToDockIndex("servicos")).toBe(2);
    expect(chapterToDockIndex("projetos")).toBe(3);
    expect(chapterToDockIndex("processo")).toBe(3);
    expect(chapterToDockIndex("sobre")).toBe(1);
  });

  it("blog e contato têm o seu ícone, e o fim não tem nenhum", () => {
    expect(chapterToDockIndex("blog")).toBe(4);
    expect(chapterToDockIndex("contato")).toBe(5);
    expect(chapterToDockIndex("fim")).toBeNull();
  });

  it("capítulo desconhecido fica em Início", () => {
    expect(chapterToDockIndex("nao-existe")).toBe(0);
  });
});

describe("routeToDockIndex", () => {
  it("os cases acendem Projetos e o blog acende Blog", () => {
    expect(routeToDockIndex("/projetos/atlas")).toBe(3);
    expect(routeToDockIndex("/blog")).toBe(4);
    expect(routeToDockIndex("/blog/meu-post")).toBe(4);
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

  it("a home e as outras rotas não têm ícone próprio", () => {
    expect(routeToDockIndex("/")).toBeNull();
    expect(routeToDockIndex("/404")).toBeNull();
  });
});

describe("dockIndexFor", () => {
  it("na home segue o capítulo, e sem capítulo é o hero", () => {
    expect(dockIndexFor("/", "sobre")).toBe(1);
    expect(dockIndexFor("/", null)).toBe(0);
  });

  it("fora da home a rota vale e o capítulo é ignorado", () => {
    expect(dockIndexFor("/blog/post", "projetos")).toBe(4);
    expect(dockIndexFor("/projetos/atlas", null)).toBe(3);
  });

  it("rota sem ícone não acende nenhum", () => {
    expect(dockIndexFor("/404", null)).toBeNull();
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
