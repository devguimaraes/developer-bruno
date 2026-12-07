import type { ReactNode } from "react";

/** Seta do cursor, desenhada na ponta (0, 0). A posição de cada quadro vem do CSS (--cur). */
export function CoverCursor({ dark = true }: { dark?: boolean }) {
  return (
    <path
      className="capa-cursor"
      d="M0 0 L0 40 L11 30 L18 46 L25 43 L18 28 L32 28 Z"
      fill={dark ? "#0B0C1F" : "#F6F5F0"}
      stroke={dark ? "#F6F5F0" : "#0B0C1F"}
      strokeWidth="3"
      strokeLinejoin="round"
    />
  );
}

/**
 * Giro da capa, sentado no canto de cima do card principal: repouso no quadro 1, carregando no 2 e
 * pronto no 3. Lima no azul e na tinta, azul-sinal no papel.
 */
export function CoverGiro({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(0.7)`}>
      <circle
        className="capa-giro__arc"
        cx="60"
        cy="60"
        r="44"
        fill="none"
        stroke={color}
        strokeWidth="13"
        strokeLinecap="round"
      />
      <g className="capa-giro__eyes" fill={color}>
        <ellipse cx="46" cy="54" rx="6" ry="9" />
        <ellipse cx="74" cy="54" rx="6" ry="9" />
      </g>
      <path
        className="capa-giro__happy"
        d="M38 60 Q46 46 54 60 M66 60 Q74 46 82 60"
        fill="none"
        stroke={color}
        strokeWidth="7"
        strokeLinecap="round"
      />
    </g>
  );
}

/** Rótulo de cima, rótulo de baixo e legenda. Somem no celular, onde virariam texto de 4px. */
export function CoverLabels({
  top,
  bottom,
  caption,
  color,
}: {
  top: string;
  bottom: string;
  caption: string;
  color: string;
}) {
  return (
    <g className="capa-label capa-mono" fill={color} fontSize="22">
      <text x="80" y="80">
        {top}
      </text>
      <text x="1520" y="930" textAnchor="end">
        {bottom}
      </text>
      <text x="800" y="930" textAnchor="middle">
        {caption}
      </text>
    </g>
  );
}

/** Um conteúdo por quadro, na ordem 1, 2 e 3: o CSS mostra só o do quadro atual. */
export function PerFrame({ frames }: { frames: readonly ReactNode[] }) {
  return (
    <>
      <g className="capa-f1">{frames[0]}</g>
      <g className="capa-f2">{frames[1]}</g>
      <g className="capa-f3">{frames[2]}</g>
    </>
  );
}
