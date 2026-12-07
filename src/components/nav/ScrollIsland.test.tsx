import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import * as framerMotion from "framer-motion";
import { setPageGiro } from "@/lib/page-giro";
import { ScrollIsland, ScrollIslandView } from "./ScrollIsland";
import { endGiroParty } from "./useGiroEggs";
import { useScrollState } from "./useScrollState";
import type { ScrollState } from "./useScrollState";

vi.mock("./useScrollState", () => ({
  LOOK_PX: 3,
  useScrollState: vi.fn(),
}));

function setDocumentHidden(hidden: boolean): void {
  Object.defineProperty(document, "hidden", {
    configurable: true,
    get: () => hidden,
  });
}

function restoreDocumentHidden(): void {
  Reflect.deleteProperty(document, "hidden");
}

function typeGiro(): void {
  act(() => {
    for (const key of ["g", "i", "r", "o"]) {
      document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    }
  });
}

function endPartyAnimation(target: Element): void {
  const event = new Event("animationend", { bubbles: true });
  Object.defineProperty(event, "animationName", { value: "g-party" });
  act(() => {
    target.dispatchEvent(event);
  });
}

const SCROLL: ScrollState = {
  progress: 62,
  direction: 1,
  fast: false,
  activeId: "processo",
  pastHero: true,
  pathname: "/",
};

beforeEach(() => {
  vi.mocked(useScrollState).mockReturnValue(SCROLL);
});

afterEach(() => {
  restoreDocumentHidden();
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
    endGiroParty();
    setPageGiro(null);
  });
});

describe("ScrollIslandView", () => {
  it("mostra o rótulo da seção e o arco com o progresso", () => {
    const { container } = render(
      <ScrollIslandView progress={62} label="// processo" direction={1} />
    );
    expect(screen.getByText("// processo")).toBeTruthy();
    const giro = container.querySelector("svg.g-giro");
    expect(giro?.getAttribute("data-progress")).toBe("62");
    expect(giro?.getAttribute("data-state")).toBeNull();
  });

  it("com o momento tonto do diretor, o Giro fica tonto", () => {
    const { container } = render(
      <ScrollIslandView progress={40} label="Projetos" direction={1} moment="dizzy" />
    );
    expect(container.querySelector(".g-island .g-giro")?.getAttribute("data-moment")).toBe("dizzy");
  });

  it("com o mouse perto, os olhos vão para ele em vez da direção da rolagem", () => {
    const { container } = render(
      <ScrollIslandView
        progress={40}
        label="Projetos"
        direction={1}
        cursorLook={{ x: 2.1, y: -2.1 }}
      />
    );
    const giro = container.querySelector<SVGSVGElement>("svg.g-giro");
    expect(giro?.style.getPropertyValue("--g-look-x")).toBe("2.1px");
    expect(giro?.style.getPropertyValue("--g-look-y")).toBe("-2.1px");
  });

  it("espiando: o passo da leitura vence o mouse e passa o tempo e a inclinação ao Giro", () => {
    const { container } = render(
      <ScrollIslandView
        progress={40}
        label="Projetos"
        direction={1}
        cursorLook={{ x: -3, y: 0 }}
        peek={{ look: { x: 3, y: 1.5 }, durationMs: 1100, ease: "inOut" }}
      />
    );
    const giro = container.querySelector<SVGSVGElement>("svg.g-giro");
    expect(giro?.style.getPropertyValue("--g-look-x")).toBe("3px");
    const box = container.querySelector<HTMLElement>(".g-island__giro");
    expect(box?.style.getPropertyValue("--g-look-dur")).toBe("1100ms");
    expect(box?.style.getPropertyValue("--g-tilt")).toBe("3deg");
  });

  it("com o menu aberto, os olhos ficam no menu mesmo com o mouse perto", () => {
    const { container } = render(
      <ScrollIslandView
        progress={40}
        label="Projetos"
        direction={-1}
        menuOpen
        cursorLook={{ x: -3, y: 0 }}
      />
    );
    const giro = container.querySelector<SVGSVGElement>("svg.g-giro");
    expect(giro?.style.getPropertyValue("--g-look-x")).toBe("0px");
    expect(giro?.style.getPropertyValue("--g-look-y")).toBe("3px");
  });

  it("no fim da página, o Giro fecha em sorriso e pula", () => {
    const { container } = render(
      <ScrollIslandView progress={100} label="// sobre" direction={1} />
    );
    const giro = container.querySelector("svg.g-giro");
    expect(giro?.getAttribute("data-state")).toBe("done");
    expect(giro?.classList.contains("is-hop")).toBe(true);
  });

  it("durante a troca de página, o Giro gira em carregando sem pular", () => {
    const { container } = render(
      <ScrollIslandView progress={100} label="// sobre" direction={1} navigating />
    );
    const giro = container.querySelector("svg.g-giro");
    expect(giro?.getAttribute("data-state")).toBe("loading");
    expect(giro?.classList.contains("is-hop")).toBe(false);
  });

  it("mostra o ícone animado da seção atual como indicador visual (não clicável) e anima na troca", () => {
    const controls = {
      start: vi.fn(),
      stop: vi.fn(),
      set: vi.fn(),
    };
    const useAnimationSpy = vi
      .spyOn(framerMotion, "useAnimation")
      .mockReturnValue(controls as never);

    try {
      const { container, rerender } = render(
        <ScrollIslandView progress={10} label="// projetos" sectionIcon="projects" direction={0} />
      );
      expect(screen.queryByRole("link", { name: "Contato" })).toBeNull();
      const badge = container.querySelector(".g-island__badge");
      expect(badge?.getAttribute("data-icon")).toBe("projects");
      expect(badge?.getAttribute("aria-hidden")).toBe("true");
      expect(badge?.querySelector("svg")).not.toBeNull();
      expect(controls.start).toHaveBeenCalledWith("animate");

      controls.start.mockClear();
      rerender(
        <ScrollIslandView progress={40} label="// scripts" sectionIcon="scripts" direction={0} />
      );
      expect(container.querySelector(".g-island__badge")?.getAttribute("data-icon")).toBe(
        "scripts"
      );
      expect(controls.start).toHaveBeenCalledWith("animate");

      controls.start.mockClear();
      rerender(
        <ScrollIslandView
          progress={60}
          label="// blog"
          sectionIcon="blog"
          direction={0}
          visible={false}
        />
      );
      expect(controls.start).not.toHaveBeenCalledWith("animate");
      expect(controls.start).toHaveBeenCalledWith("normal");

      controls.start.mockClear();
      rerender(
        <ScrollIslandView
          progress={60}
          label="// blog"
          sectionIcon="blog"
          direction={0}
          visible={true}
        />
      );
      expect(controls.start).toHaveBeenCalledWith("animate");

      controls.start.mockClear();
      rerender(
        <ScrollIslandView
          progress={60}
          label="// blog"
          sectionIcon="blog"
          direction={0}
          reducedMotion
        />
      );
      expect(container.querySelector(".g-island__badge")?.getAttribute("data-icon")).toBe("blog");
      expect(controls.start).not.toHaveBeenCalledWith("animate");
      expect(controls.start).toHaveBeenCalledWith("normal");
    } finally {
      useAnimationSpy.mockRestore();
    }
  });

  it("o botão do menu anuncia o estado e vira fechar quando aberto", () => {
    const { rerender } = render(
      <ScrollIslandView progress={10} label="// projetos" direction={0} />
    );
    const toggle = screen.getByRole("button", { name: "Abrir menu" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    rerender(<ScrollIslandView progress={10} label="// projetos" direction={0} menuOpen />);
    const closeToggle = screen.getByRole("button", { name: "Fechar menu" });
    expect(closeToggle.getAttribute("aria-expanded")).toBe("true");
  });

  it("menu aberto lista Início e as cinco entradas num diálogo e leva o foco ao primeiro item", () => {
    render(<ScrollIslandView progress={10} label="// projetos" direction={0} menuOpen />);
    const dialog = screen.getByRole("dialog");
    const items = within(dialog)
      .getAllByRole("link")
      .map(link => link.textContent);
    expect(items).toEqual(["Início", "Sobre", "Projetos", "Blog", "Scripts", "Contato"]);
    expect(within(dialog).getByRole("link", { name: "Início" })).toHaveAttribute("href", "/");
    expect(document.activeElement).toBe(within(dialog).getAllByRole("link")[0]);
  });

  it("marca a seção atual no menu com aria-current", () => {
    render(
      <ScrollIslandView
        progress={10}
        label="// projetos"
        direction={0}
        menuOpen
        activeId="projetos"
      />
    );
    const current = within(screen.getByRole("dialog")).getByRole("link", { name: "Projetos" });
    expect(current.getAttribute("aria-current")).toBe("true");
  });

  it("chama onToggleMenu ao tocar no botão", () => {
    const onToggleMenu = vi.fn();
    render(
      <ScrollIslandView
        progress={10}
        label="// projetos"
        direction={0}
        onToggleMenu={onToggleMenu}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }));
    expect(onToggleMenu).toHaveBeenCalledTimes(1);
  });

  it("some (data-visible=false) quando a ilha não deve aparecer", () => {
    const { container } = render(
      <ScrollIslandView progress={0} label="// início" direction={0} visible={false} />
    );
    expect(container.querySelector(".g-island-dock")?.getAttribute("data-visible")).toBe("false");
  });

  it("liga data-fast para o giro extra na rolagem rápida", () => {
    const { container } = render(
      <ScrollIslandView progress={30} label="// processo" direction={1} fast />
    );
    expect(container.querySelector(".g-island")?.getAttribute("data-fast")).toBe("true");
  });

  it("dorme quando a prop asleep está ligada, mesmo no fim da página", () => {
    const { container } = render(
      <ScrollIslandView progress={100} label="// sobre" direction={1} asleep />
    );
    const giro = container.querySelector("svg.g-giro");
    expect(giro?.getAttribute("data-state")).toBe("sleeping");
    expect(giro?.classList.contains("is-hop")).toBe(false);
    expect(giro?.classList.contains("is-party")).toBe(false);
  });

  it("festeja com data-state celebrating e a classe is-party", () => {
    const { container } = render(
      <ScrollIslandView progress={100} label="// sobre" direction={1} celebrating />
    );
    const giro = container.querySelector("svg.g-giro");
    expect(giro?.getAttribute("data-state")).toBe("celebrating");
    expect(giro?.classList.contains("is-party")).toBe(true);
    expect(giro?.classList.contains("is-hop")).toBe(false);
  });

  it("no fim da página, o sorriso e o pulo vencem o Giro de erro da página", () => {
    const { container } = render(
      <ScrollIslandView progress={100} label="// sobre" direction={1} pageGiro="error" />
    );
    const giro = container.querySelector("svg.g-giro");
    expect(giro?.getAttribute("data-state")).toBe("done");
    expect(giro?.classList.contains("is-hop")).toBe(true);
  });
});

describe("ScrollIsland", () => {
  it("usa o rótulo da seção em leitura", () => {
    render(<ScrollIsland />);
    expect(screen.getByText("// processo")).toBeTruthy();
  });

  it("inverte com a superfície: tinta sobre projetos, papel sobre processo", () => {
    vi.mocked(useScrollState).mockReturnValue({ ...SCROLL, activeId: "projetos" });
    const { container, unmount } = render(<ScrollIsland />);
    expect(container.querySelector(".g-island")?.getAttribute("data-tone")).toBe("dark");
    unmount();

    vi.mocked(useScrollState).mockReturnValue({ ...SCROLL, activeId: "processo" });
    const second = render(<ScrollIsland />);
    expect(second.container.querySelector(".g-island")?.getAttribute("data-tone")).toBe("light");
  });

  it("sem seção, usa a aba da rota e o ícone correspondente", () => {
    vi.mocked(useScrollState).mockReturnValue({ ...SCROLL, activeId: null, pathname: "/blog" });
    const { container, unmount } = render(<ScrollIsland />);
    expect(screen.getByText("// blog")).toBeTruthy();
    expect(container.querySelector(".g-island__badge")?.getAttribute("data-icon")).toBe("blog");
    unmount();

    vi.mocked(useScrollState).mockReturnValue({ ...SCROLL, activeId: null, pathname: "/scripts" });
    const second = render(<ScrollIsland />);
    expect(screen.getByText("// scripts")).toBeTruthy();
    expect(second.container.querySelector(".g-island__badge")?.getAttribute("data-icon")).toBe(
      "scripts"
    );
  });

  it("abre e fecha o menu, e Escape fecha e devolve o foco ao botão", () => {
    render(<ScrollIsland />);
    const toggle = screen.getByRole("button", { name: "Abrir menu" });
    fireEvent.click(toggle);
    expect(screen.getByRole("dialog")).toBeTruthy();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(document.getElementById("scroll-island-toggle"));
  });

  it("clique fora, troca de página e mudança de hash fecham o menu sem mexer no foco", () => {
    render(<ScrollIsland />);
    const toggle = screen.getByRole("button", { name: "Abrir menu" });
    const open = () => {
      if (!screen.queryByRole("dialog"))
        fireEvent.click(screen.getByRole("button", { name: /menu/i }));
    };

    fireEvent.click(toggle);
    fireEvent.pointerDown(within(screen.getByRole("dialog")).getAllByRole("link")[0]);
    expect(screen.getByRole("dialog")).toBeTruthy();

    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("dialog")).toBeNull();

    open();
    act(() => {
      document.dispatchEvent(new Event("astro:before-preparation"));
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    // O estado de navegação é de módulo: termina a troca para não vazar para os outros testes.
    act(() => {
      document.dispatchEvent(new Event("astro:page-load"));
    });

    open();
    act(() => {
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("não mostra giro extra quando o movimento está reduzido", () => {
    const matchMedia = vi.mocked(window.matchMedia);
    const original = matchMedia.getMockImplementation();
    matchMedia.mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    vi.mocked(useScrollState).mockReturnValue({ ...SCROLL, fast: true });

    try {
      const { container } = render(<ScrollIsland />);
      expect(container.querySelector(".g-island")?.getAttribute("data-fast")).toBeNull();
    } finally {
      if (original) matchMedia.mockImplementation(original);
    }
  });

  it("mostra o Giro da página enquanto a leitura não acabou", () => {
    setPageGiro("error");
    const { container } = render(<ScrollIsland />);
    expect(container.querySelector("svg.g-giro")?.getAttribute("data-state")).toBe("error");
  });

  it("dorme com a aba inativa e acorda quando ela volta", () => {
    setDocumentHidden(true);
    const { container } = render(<ScrollIsland />);
    expect(container.querySelector("svg.g-giro")?.getAttribute("data-state")).toBe("sleeping");

    setDocumentHidden(false);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(container.querySelector("svg.g-giro")?.getAttribute("data-state")).toBeNull();
  });

  it("festeja ao digitar giro e encerra quando a animação acaba", () => {
    const { container } = render(<ScrollIsland />);
    typeGiro();
    const giro = container.querySelector("svg.g-giro");
    expect(giro?.getAttribute("data-state")).toBe("celebrating");
    expect(giro?.classList.contains("is-party")).toBe(true);

    const body = giro?.querySelector(".g-giro__body");
    expect(body).toBeTruthy();
    if (body) endPartyAnimation(body);
    expect(container.querySelector("svg.g-giro")?.getAttribute("data-state")).toBeNull();
    expect(container.querySelector("svg.g-giro")?.classList.contains("is-party")).toBe(false);
  });
});
