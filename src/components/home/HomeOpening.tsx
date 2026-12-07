import { useCallback, useRef } from "react";
import { Hero } from "@/components/hero/Hero";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { DISC_END, EXIT_AT, OPENING_TOTAL } from "./opening-stage";
import { type SceneBuilder, useChapterScenes } from "./story/useChapterScenes";

/**
 * Abertura: a hero e a passagem de cor (azul -> papel) até Serviços. Sem data-scenes (sem JS ou
 * movimento reduzido), renderiza só a hero em altura natural.
 */
export function HomeOpening() {
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);

  const buildScene = useCallback<SceneBuilder>(({ gsap, scene }) => {
    const sec = sectionRef.current;
    if (!sec) return;
    const disc = sec.querySelector<HTMLElement>(".ab-disc");
    const exit = sec.querySelector<HTMLElement>(".ab-exit");
    if (!disc || !exit) return;

    const stageW = sec.clientWidth;
    const radius =
      Math.hypot(Math.max(exit.offsetLeft, stageW - exit.offsetLeft), exit.offsetTop) + 40;

    // Toda variável animada ganha valor inicial: sem isso o GSAP parte de zero.
    gsap.set(disc, {
      "--dx": `${exit.offsetLeft}px`,
      "--dy": `${exit.offsetTop}px`,
      "--dr": "0px",
    });

    const tl = scene(sec);
    tl.to(
      disc,
      { "--dr": `${radius}px`, duration: DISC_END - EXIT_AT, ease: "power2.in" },
      EXIT_AT
    ).to({}, { duration: 0.01 }, OPENING_TOTAL);
  }, []);

  useChapterScenes(buildScene, [], {
    scope: sectionRef,
    enabled: reducedMotion ? false : undefined,
  });

  return (
    <section className="ab g-azul" id="hero" ref={sectionRef}>
      <div className="ab-stage g-azul">
        <Hero />

        {/* A saída fica sobre o disco de papel, que não é ancestral dela: declara a superfície. */}
        <i
          className="hs-stop ab-exit"
          data-stop="exit"
          data-size="64"
          data-surface="g-papel"
          aria-hidden="true"
        />
        <div className="hs-disc ab-disc g-papel" aria-hidden="true" />
      </div>
    </section>
  );
}
