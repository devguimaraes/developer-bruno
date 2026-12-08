import { type CSSProperties, useCallback, useRef, useState } from "react";
import { PROCESS_STEPS } from "@/components/giro/process-data";
import { useLocale } from "@/hooks/useLocale";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { t } from "@/lib/i18n";
import {
  PROCESS_DISC,
  PROCESS_SCENE_OUT_FOR,
  PROCESS_SCENES,
  PROCESS_STATIONS,
  PROCESS_TOTAL,
  calcProcessBeatTime,
  calcProcessDiscRadius,
  calcProcessMobileCamera,
  calcProcessScrollTop,
  calcProcessStage,
  processSnapPoints,
} from "./process-stage";
import {
  ProcessCodeScene,
  ProcessDesignScene,
  ProcessLaunchScene,
  ProcessTalkScene,
} from "./ProcessScenes";
import { BeatSnap } from "./story/BeatSnap";
import { calcSceneProgress, createBeatPlayer } from "./story/beats";
import { SCENE_MOBILE_QUERY } from "./story/chapters";
import { type SceneBuilder, useChapterScenes } from "./story/useChapterScenes";

/** Fração da tela em que o topo do capítulo precisa estar para a primeira etapa começar. */
const ENTER_AT = 0.45;
const SNAP_POINTS = processSnapPoints();

/** Escala extra no mobile para compensar o ângulo mais frontal sem alterar a câmera testada. */
const MOBILE_SCENE_SCALE = 1.45;

/**
 * Processo: quatro cenas animadas em perspectiva 3D frontal (conversa, desenho, código e entrega),
 * guiadas pela rolagem, com a linha de estações embaixo. Sem data-scenes é leitura em ordem.
 */
export function HomeProcess() {
  const locale = useLocale();
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const [stage, setStage] = useState(0);
  const stageRef = useRef(0);

  const show = useCallback((i: number) => {
    if (stageRef.current === i) return;
    stageRef.current = i;
    setStage(i);
  }, []);

  const buildScene = useCallback<SceneBuilder>(
    ({ gsap, ScrollTrigger, scene, setVars }) => {
      const sec = sectionRef.current;
      if (!sec) return;
      const q = (s: string) => sec.querySelector<HTMLElement>(s);
      const qa = (s: string) => [...sec.querySelectorAll<HTMLElement>(s)];
      const iso = q(".pc-iso");
      const scenes = qa(".pc-scene");
      const disc = q(".pc-disc");
      const fill = q(".pc-line__fill");
      if (!iso || scenes.length !== PROCESS_SCENES.length || !disc || !fill) return;

      const W = window.innerWidth;
      const H = window.innerHeight;
      const mobile = window.matchMedia(SCENE_MOBILE_QUERY).matches;
      const mobileCam = calcProcessMobileCamera(W, H);
      const origin = mobile
        ? { x: mobileCam.x, y: mobileCam.y, k: mobileCam.k * MOBILE_SCENE_SCALE }
        : { x: W * 0.66, y: H * 0.56, k: Math.min(1.12, Math.max(0.86, W / 1320)) };
      const place = mobile ? PROCESS_STATIONS.mobile : PROCESS_STATIONS.desktop;

      // Ângulo mais frontal para leitura clara das quatro cenas mantendo profundidade 3D.
      setVars(iso, {
        "--ox": `${origin.x}px`,
        "--oy": `${origin.y}px`,
        "--k": origin.k,
        "--rx": "34deg",
        "--rz": "-18deg",
      });
      gsap.set(scenes, { autoAlpha: 0, "--sz": "-36px" });
      setVars(disc, { "--dx": "50%", "--dy": "50%", "--dr": "0px" });

      // As batidas tocam no tempo, não na rolagem: a rolagem escolhe a etapa e a cena vai até o
      // ponto em que a etapa dela está no palco, mesmo com a rolagem parada.
      const beats = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      for (const [i, timing] of PROCESS_SCENES.entries()) {
        const el = scenes[i];
        beats.to(
          el,
          { autoAlpha: 1, "--sz": "0px", duration: timing.inFor, ease: "power2.out" },
          timing.in
        );
        if (timing.out === undefined) continue;
        beats.to(
          el,
          { autoAlpha: 0, "--sz": "44px", duration: PROCESS_SCENE_OUT_FOR, ease: "power2.in" },
          timing.out
        );
      }

      let inView = sec.getBoundingClientRect().top < H * ENTER_AT;
      const player = createBeatPlayer(beats);
      const playTo = (nextStage: number) =>
        player.playTo(calcProcessBeatTime(inView ? nextStage : -1));

      // Só a linha de estações e a troca de cor da saída seguem a rolagem.
      const tl = scene(sec, {
        onUpdate: (self: { progress: number }) => {
          const next = calcProcessStage(self.progress);
          if (next !== stageRef.current) playTo(next);
          show(next);
        },
      });
      tl.fromTo(fill, { scaleX: place[0] / 100 }, { scaleX: place[3] / 100, duration: 3.6 }, 0.2)
        .to(
          disc,
          {
            "--dr": `${calcProcessDiscRadius(W, H)}px`,
            duration: PROCESS_DISC.duration,
            ease: "power2.in",
          },
          PROCESS_DISC.at
        )
        .to({}, { duration: 0.01 }, PROCESS_TOTAL);

      const enter = ScrollTrigger.create({
        trigger: sec,
        start: `top ${ENTER_AT * 100}%`,
        onToggle: (self: { isActive: boolean; progress: number }) => {
          inView = self.isActive || self.progress > 0;
          playTo(stageRef.current);
        },
      });

      const current = calcProcessStage(
        calcSceneProgress(sec.getBoundingClientRect(), window.innerHeight)
      );
      player.jumpTo(calcProcessBeatTime(inView ? current : -1));
      show(current);
      return () => {
        enter.kill();
        player.kill();
      };
    },
    [show]
  );

  useChapterScenes(buildScene, [], {
    scope: sectionRef,
    enabled: reducedMotion ? false : undefined,
  });

  // Com as cenas, a rolagem decide a etapa; trocar antes faria o texto piscar no caminho.
  const goTo = (i: number) => {
    const sec = sectionRef.current;
    const scenes = document.documentElement.getAttribute("data-scenes") === "on";
    const len = sec ? sec.offsetHeight - window.innerHeight : 0;
    if (!sec || reducedMotion || !scenes || len <= 0) {
      show(i);
      return;
    }
    const top = sec.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: calcProcessScrollTop(i, top, len), behavior: "smooth" });
  };

  const total = String(PROCESS_STEPS.length);

  return (
    <section className="pc-ch g-tinta" id="processo" aria-labelledby="pc-title" ref={sectionRef}>
      <div className="pc-stage">
        <div className="pc-head">
          <p className="g-eyebrow">{t(locale, "process.label")}</p>
          <h2 className="pc-title" id="pc-title">
            {t(locale, "process.title")}
          </h2>
          <p className="pc-intro">{t(locale, "process.intro")}</p>
        </div>

        <div className="hb pc-world" aria-hidden="true">
          <div className="iso pc-iso">
            <div className="pc-grid" />

            <ProcessTalkScene locale={locale} active={stage === 0} />
            <ProcessDesignScene locale={locale} active={stage === 1} />
            <ProcessCodeScene locale={locale} active={stage === 2} />
            <ProcessLaunchScene locale={locale} active={stage === 3} />
          </div>
        </div>

        <div className="pc-copy">
          {PROCESS_STEPS.map((step, i) => (
            <div key={step.id} className={`pc-slot${stage === i ? " is-on" : ""}`}>
              <p className="pc-count">
                {t(locale, "process.counter")
                  .replace("{n}", String(step.number))
                  .replace("{total}", total)}
              </p>
              <h3 className="pc-name">{t(locale, step.nameKey)}</h3>
              <p className="pc-body">{t(locale, step.bodyKey)}</p>
              <p className="pc-get">
                <b>{t(locale, "process.deliverable_label")}</b> {t(locale, step.deliverableKey)}
              </p>
              <ul className="pc-tools">
                {step.groups.flatMap(group =>
                  group.tools.map(tool => <li key={tool.slug}>{tool.name}</li>)
                )}
              </ul>
            </div>
          ))}
        </div>

        <div className="pc-line">
          <div className="pc-line__rail" />
          <div className="pc-line__fill" />
          {PROCESS_STEPS.map((step, i) => (
            <button
              key={step.id}
              type="button"
              className={`pc-st${i <= stage ? " is-past" : ""}`}
              aria-current={stage === i ? "step" : undefined}
              style={
                {
                  "--pd": `${PROCESS_STATIONS.desktop[i]}%`,
                  "--pm": `${PROCESS_STATIONS.mobile[i]}%`,
                } as CSSProperties
              }
              onClick={() => goTo(i)}
            >
              <i
                className="hs-stop pc-st__stop"
                data-stop={`pc${i}`}
                data-size="48"
                data-size-m="48"
                aria-hidden="true"
              />
              {t(locale, step.nameKey)}
            </button>
          ))}
        </div>

        <div className="hs-disc pc-disc g-azul" aria-hidden="true" />
      </div>
      <BeatSnap sectionRef={sectionRef} points={SNAP_POINTS} />
    </section>
  );
}
