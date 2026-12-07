import { describe, expect, it } from "vitest";
import { calcOpeningStep, EXIT_AT, HAND_AT } from "./opening-stage";

describe("calcOpeningStep", () => {
  it("antes da passagem de mão mantém o HomeGiro escondido na hero", () => {
    expect(calcOpeningStep(0)).toEqual({ k: "hand", stop: "hero", state: "done", hidden: true });
    expect(calcOpeningStep(HAND_AT - 0.01).hidden).toBe(true);
  });

  it("na passagem de mão assume na hero curioso antes de saltar para a saída", () => {
    expect(calcOpeningStep(HAND_AT)).toEqual({ k: "rest", stop: "hero", state: "curious" });
    expect(calcOpeningStep(EXIT_AT - 0.01)).toEqual({ k: "rest", stop: "hero", state: "curious" });
  });

  it("a partir de EXIT_AT salta para a parada de saída até o fim da abertura", () => {
    expect(calcOpeningStep(EXIT_AT)).toEqual({ k: "exit", stop: "exit", state: "curious" });
    expect(calcOpeningStep(1)).toEqual({ k: "exit", stop: "exit", state: "curious" });
  });

  it("trata NaN e valores fora da faixa com segurança", () => {
    expect(calcOpeningStep(Number.NaN)).toEqual({
      k: "hand",
      stop: "hero",
      state: "done",
      hidden: true,
    });
    expect(calcOpeningStep(-0.5).k).toBe("hand");
    expect(calcOpeningStep(2).k).toBe("exit");
  });
});
