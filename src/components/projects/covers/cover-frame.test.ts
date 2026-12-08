import { describe, expect, it } from "vitest";
import { coverMode, nextCoverStep } from "./cover-frame";

describe("coverMode", () => {
  it("sem cenas (a cena da home nunca montou) deixa o CSS decidir", () => {
    expect(coverMode({ index: 0, step: null, reducedMotion: false })).toBe("intro");
  });

  it("com movimento reduzido fica no quadro final", () => {
    expect(coverMode({ index: 0, step: null, reducedMotion: true })).toBe("done");
    expect(coverMode({ index: 3, step: { active: 1, seen: 1 }, reducedMotion: true })).toBe("done");
  });

  it("a janela ativa toca o gesto", () => {
    expect(coverMode({ index: 2, step: { active: 2, seen: 2 }, reducedMotion: false })).toBe(
      "play"
    );
  });

  it("janela que ainda não entrou espera no quadro 1", () => {
    expect(coverMode({ index: 3, step: { active: 2, seen: 2 }, reducedMotion: false })).toBe(
      "rest"
    );
    expect(coverMode({ index: 0, step: { active: -1, seen: -1 }, reducedMotion: false })).toBe(
      "rest"
    );
  });

  it("janela que já passou fica no quadro final, mesmo voltando a rolagem", () => {
    expect(coverMode({ index: 1, step: { active: 2, seen: 2 }, reducedMotion: false })).toBe(
      "done"
    );
    // Rolou de volta para antes da primeira janela: as já vistas não voltam ao quadro 1.
    expect(coverMode({ index: 2, step: { active: -1, seen: 4 }, reducedMotion: false })).toBe(
      "done"
    );
  });
});

describe("nextCoverStep", () => {
  it("a primeira janela entra: ela é a ativa e a última vista", () => {
    expect(nextCoverStep(null, 0, 5)).toEqual({ active: 0, seen: 0 });
  });

  it("voltar a rolagem não diminui as janelas vistas", () => {
    expect(nextCoverStep({ active: 3, seen: 3 }, -1, 5)).toEqual({ active: -1, seen: 3 });
  });

  it("na pilha deitada todas as janelas contam como vistas", () => {
    expect(nextCoverStep({ active: 2, seen: 2 }, 5, 5)).toEqual({ active: 5, seen: 4 });
  });

  it("devolve o mesmo objeto quando a janela ativa não muda", () => {
    const step = { active: 2, seen: 2 };
    expect(nextCoverStep(step, 2, 5)).toBe(step);
  });
});
