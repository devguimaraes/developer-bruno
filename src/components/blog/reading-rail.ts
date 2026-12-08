// Trilho de leitura do post (#142): minutos restantes e o tamanho do texto (A− / A+).
import { useEffect, useState } from "react";

export const TEXT_SIZES = [17, 19, 21] as const;
export type TextSize = (typeof TEXT_SIZES)[number];
export const DEFAULT_TEXT_SIZE: TextSize = 19;

const STORAGE_KEY = "post-text-size";

/** Minutos que faltam, arredondados para cima: 8 min com 13% lido dá 7. */
export function minutesLeft(readMinutes: number, progress: number): number {
  const ratio = Math.min(Math.max(progress, 0), 100) / 100;
  return Math.ceil(readMinutes * (1 - ratio));
}

/** Um passo na escala de tamanhos, preso nas pontas. */
export function stepTextSize(current: TextSize, step: -1 | 1): TextSize {
  const index = TEXT_SIZES.indexOf(current);
  const next = Math.min(Math.max(index + step, 0), TEXT_SIZES.length - 1);
  return TEXT_SIZES[next] ?? current;
}

function isTextSize(value: number): value is TextSize {
  return (TEXT_SIZES as readonly number[]).includes(value);
}

/**
 * Tamanho escolhido por quem lê, guardado no localStorage. `chosen` fica nulo até haver escolha:
 * sem ela, o CSS usa o padrão de cada largura (19 no computador, 18 no celular).
 * A leitura acontece depois da hidratação, para o HTML do servidor bater com o do cliente.
 */
export function useTextSize() {
  const [chosen, setChosen] = useState<TextSize | null>(null);

  useEffect(() => {
    try {
      const stored = Number(window.localStorage.getItem(STORAGE_KEY));
      if (isTextSize(stored)) setChosen(stored);
    } catch {
      // Storage bloqueado (aba anônima, cookies desligados): fica o tamanho padrão.
    }
  }, []);

  const change = (step: -1 | 1) => {
    const next = stepTextSize(chosen ?? DEFAULT_TEXT_SIZE, step);
    setChosen(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      // Sem storage a escolha vale só nesta visita, o que é o esperado nesse caso.
    }
  };

  return { size: chosen ?? DEFAULT_TEXT_SIZE, chosen, change };
}
