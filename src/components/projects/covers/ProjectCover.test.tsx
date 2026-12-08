import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { homeCases } from "@/data/projects";
import { ProjectCover } from "./ProjectCover";

const frameOf = () => screen.getByRole("img").getAttribute("data-frame");

describe("ProjectCover", () => {
  it.each(homeCases.map(project => [project.slug] as const))(
    "a capa de %s é uma imagem com rótulo em pt e en",
    slug => {
      const { unmount } = render(<ProjectCover slug={slug} locale="pt" mode="done" />);
      const pt = screen.getByRole("img").getAttribute("aria-label");
      unmount();
      render(<ProjectCover slug={slug} locale="en" mode="done" />);
      const en = screen.getByRole("img").getAttribute("aria-label");
      expect(pt).toMatch(/^Capa d[oa] /);
      expect(en).toMatch(/^Cover for /);
    }
  );

  it("mostra o texto do Giro no idioma do site", () => {
    const { rerender } = render(<ProjectCover slug="agencia-multi-br" locale="pt" mode="done" />);
    expect(screen.getByText("os três em bom")).toBeInTheDocument();
    rerender(<ProjectCover slug="agencia-multi-br" locale="en" mode="done" />);
    expect(screen.getByText("all three good")).toBeInTheDocument();
  });

  describe("gesto", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it("antes de a cena decidir fica em intro, para o CSS escolher o quadro", () => {
      render(<ProjectCover slug="estudio-entre" locale="pt" mode="intro" />);
      expect(frameOf()).toBe("intro");
    });

    it("toca 1, 2 e 3 uma vez e não repete quando a janela volta a ficar ativa", () => {
      const { rerender } = render(<ProjectCover slug="estudio-entre" locale="pt" mode="rest" />);
      expect(frameOf()).toBe("1");

      rerender(<ProjectCover slug="estudio-entre" locale="pt" mode="play" />);
      expect(frameOf()).toBe("1");
      act(() => vi.advanceTimersByTime(600));
      expect(frameOf()).toBe("2");
      act(() => vi.advanceTimersByTime(1100));
      expect(frameOf()).toBe("3");

      rerender(<ProjectCover slug="estudio-entre" locale="pt" mode="done" />);
      rerender(<ProjectCover slug="estudio-entre" locale="pt" mode="play" />);
      act(() => vi.advanceTimersByTime(2000));
      expect(frameOf()).toBe("3");
    });

    it("se a janela sai no meio do gesto, vai direto ao quadro final", () => {
      const { rerender } = render(<ProjectCover slug="movies-bremen" locale="pt" mode="play" />);
      act(() => vi.advanceTimersByTime(600));
      expect(frameOf()).toBe("2");
      rerender(<ProjectCover slug="movies-bremen" locale="pt" mode="done" />);
      expect(frameOf()).toBe("3");
      act(() => vi.advanceTimersByTime(2000));
      expect(frameOf()).toBe("3");
    });
  });
});
