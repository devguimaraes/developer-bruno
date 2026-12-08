import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { setLocale } from "@/lib/i18n";
import { HomeOpening } from "./HomeOpening";

afterEach(() => {
  act(() => setLocale("pt"));
});

describe("HomeOpening", () => {
  it("a abertura é uma seção #hero com a hero dentro e sem o capítulo Estados", () => {
    render(<HomeOpening />);

    const section = document.getElementById("hero");
    expect(section?.tagName).toBe("SECTION");
    expect(section?.querySelector("section.hb")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Interfaces com vida.");
    expect(document.querySelector(".ab-demo")).toBeNull();
    expect(document.querySelector(".ab-grid")).toBeNull();
  });

  it("mantém as paradas do Giro na hero e na saída, com o disco de passagem em papel", () => {
    render(<HomeOpening />);

    expect(document.querySelectorAll('[data-stop="hero"]')).toHaveLength(1);
    expect(document.querySelectorAll('[data-stop="exit"]')).toHaveLength(1);
    expect(document.querySelectorAll('[data-stop="card"]')).toHaveLength(0);
    expect(document.querySelector(".ab-disc.g-papel")).not.toBeNull();
  });
});
