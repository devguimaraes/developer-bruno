import { describe, expect, it } from "vitest";
import { minutesLeft, stepTextSize } from "./reading-rail";

describe("minutesLeft", () => {
  it("arredonda para cima o que falta", () => {
    expect(minutesLeft(8, 0)).toBe(8);
    expect(minutesLeft(8, 13)).toBe(7);
    expect(minutesLeft(8, 99)).toBe(1);
    expect(minutesLeft(8, 100)).toBe(0);
  });

  it("prende o progresso entre 0 e 100", () => {
    expect(minutesLeft(5, -20)).toBe(5);
    expect(minutesLeft(5, 140)).toBe(0);
  });
});

describe("stepTextSize", () => {
  it("anda um passo e para nas pontas", () => {
    expect(stepTextSize(19, 1)).toBe(21);
    expect(stepTextSize(21, 1)).toBe(21);
    expect(stepTextSize(19, -1)).toBe(17);
    expect(stepTextSize(17, -1)).toBe(17);
  });
});
