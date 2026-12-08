/**
 * Quadro da capa, lido pelo CSS (giro-capas.css) em data-frame. "intro" é o valor antes de a
 * cena decidir: quadro 1 com html[data-scenes="on"], quadro 3 sem. Assim o HTML pré-renderizado já
 * sai certo e o movimento reduzido nunca vê o quadro 1.
 */
export type CoverFrame = "intro" | "1" | "2" | "3";

/**
 * O que a capa faz: esperar o CSS (intro), parar no quadro 1 (rest), tocar o gesto uma vez
 * (play) ou ficar no quadro final (done).
 */
export type CoverMode = "intro" | "rest" | "play" | "done";

/** Onde a cena da home está: a janela ativa e a última que já entrou (as duas -1 antes da primeira). */
export interface CoverStep {
  active: number;
  seen: number;
}

/** Tempo do gesto, em ms: espera antes do quadro 2 e quanto o quadro 2 fica antes do 3. */
export const COVER_GESTURE = { start: 600, hold: 1100 } as const;

/**
 * Modo da capa da janela `index`. Sem `step` a cena da home não montou (sem cenas): o CSS decide.
 * A janela ativa toca o gesto, as que ainda não entraram esperam no quadro 1 e as que já entraram
 * ficam no quadro final, mesmo quando a rolagem volta.
 */
export function coverMode({
  index,
  step,
  reducedMotion,
}: {
  index: number;
  step: CoverStep | null;
  reducedMotion: boolean;
}): CoverMode {
  if (reducedMotion) return "done";
  if (!step) return "intro";
  if (index > step.seen) return "rest";
  if (index === step.active) return "play";
  return "done";
}

/**
 * Próximo passo da cena da home quando a janela ativa vira `active` (ver calcProjectActive).
 * "seen" nunca diminui: o gesto toca uma vez. Com a pilha deitada (`active === count`) todas
 * contam como vistas. Sem mudança devolve o mesmo objeto, para o React não renderizar de novo.
 */
export function nextCoverStep(prev: CoverStep | null, active: number, count: number): CoverStep {
  if (prev?.active === active) return prev;
  return { active, seen: Math.max(prev?.seen ?? -1, Math.min(active, count - 1)) };
}
