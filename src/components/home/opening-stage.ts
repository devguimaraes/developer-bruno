import type { ChapterStep } from "./story/chapters";

/** Duração da abertura, em unidades da linha do tempo. */
export const OPENING_TOTAL = 1;
/** Início da passagem de mão: o Giro da entrada entrega o lugar ao HomeGiro. */
export const HAND_AT = 0.05;
/** A partir daqui o HomeGiro salta para a saída e o disco de papel abre até Serviços. */
export const EXIT_AT = 0.25;
/** O disco termina de cobrir a tela antes do palco soltar o sticky. */
export const DISC_END = 0.95;

/** Onde o Giro deve estar e com que rosto, para um progresso da abertura (0 a 1). */
export function calcOpeningStep(progress: number): ChapterStep {
  const p = Number.isNaN(progress) ? 0 : Math.max(0, Math.min(1, progress));
  if (p < HAND_AT) return { k: "hand", stop: "hero", state: "done", hidden: true };
  if (p < EXIT_AT) return { k: "rest", stop: "hero", state: "curious" };
  return { k: "exit", stop: "exit", state: "curious" };
}
