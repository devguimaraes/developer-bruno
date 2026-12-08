import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { SiteHeader } from "./SiteHeader";
import { useScrollState } from "./useScrollState";
import type { ScrollState } from "./useScrollState";

vi.mock("./useScrollState", () => ({
  LOOK_PX: 3,
  useScrollState: vi.fn(),
}));

const SCROLL: ScrollState = {
  progress: 0,
  direction: 0,
  fast: false,
  activeId: "projetos",
  pastHero: false,
  pathname: "/",
};

beforeEach(() => {
  vi.mocked(useScrollState).mockReturnValue(SCROLL);
});

describe("SiteHeader", () => {
  it("tem a assinatura e as cinco entradas no menu principal", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: "Bruno Guimarães, início" })).toBeTruthy();
    const nav = screen.getByRole("navigation", { name: "Principal" });
    const items = within(nav)
      .getAllByRole("link")
      .map(link => link.textContent);
    expect(items).toEqual(["Sobre", "Projetos", "Blog", "Scripts", "Contato"]);
  });

  it("marca só a seção atual com aria-current", () => {
    render(<SiteHeader />);
    const nav = screen.getByRole("navigation", { name: "Principal" });
    expect(within(nav).getByRole("link", { name: "Projetos" }).getAttribute("aria-current")).toBe(
      "true"
    );
    const sobre = within(nav).getByRole("link", { name: "Sobre" });
    expect(sobre.getAttribute("aria-current")).toBeNull();
  });

  it("os links apontam para as páginas próprias (Sobre, Blog, Scripts) ou seções da home", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: "Sobre" }).getAttribute("href")).toBe("/sobre");
    expect(screen.getByRole("link", { name: "Projetos" }).getAttribute("href")).toBe("/#projetos");
    expect(screen.getByRole("link", { name: "Blog" }).getAttribute("href")).toBe("/blog");
    expect(screen.getByRole("link", { name: "Scripts" }).getAttribute("href")).toBe("/scripts");
    expect(screen.getByRole("link", { name: "Contato" }).getAttribute("href")).toBe("/#contato");
  });

  it("nas páginas Sobre e Blog, o link correspondente é a página atual", () => {
    vi.mocked(useScrollState).mockReturnValue({ ...SCROLL, activeId: null, pathname: "/sobre/" });
    const { rerender } = render(<SiteHeader />);
    expect(screen.getByRole("link", { name: "Sobre" }).getAttribute("aria-current")).toBe("page");

    vi.mocked(useScrollState).mockReturnValue({
      ...SCROLL,
      activeId: null,
      pathname: "/blog/meu-post",
    });
    rerender(<SiteHeader />);
    expect(screen.getByRole("link", { name: "Blog" }).getAttribute("aria-current")).toBe("page");
  });

  it("traz a troca de idioma pt e en", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("group", { name: "Idioma" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "pt" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "en" })).toBeTruthy();
  });

  it("fica escondido no celular (hidden, md:block)", () => {
    const { container } = render(<SiteHeader />);
    expect(container.firstElementChild?.className).toContain("hidden");
    expect(container.querySelector("[data-site-header]")).not.toBeNull();
  });
});
