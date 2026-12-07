import { type CSSProperties, useCallback, useId, useRef, useState } from "react";
import { PROCESS_STEPS } from "@/components/giro/process-data";
import { useLocale } from "@/hooks/useLocale";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { t } from "@/lib/i18n";
import {
  PROCESS_DISC,
  PROCESS_STATIONS,
  PROCESS_TOTAL,
  calcProcessBeatTime,
  calcProcessDiscRadius,
  calcProcessMobileCamera,
  calcProcessScrollTop,
  calcProcessStage,
  processSnapPoints,
} from "./process-stage";
import { BeatSnap } from "./story/BeatSnap";
import { calcSceneProgress, createBeatPlayer } from "./story/beats";
import { SCENE_MOBILE_QUERY } from "./story/chapters";
import { type SceneBuilder, useChapterScenes } from "./story/useChapterScenes";

/** Fração da tela em que o topo do capítulo precisa estar para a primeira etapa começar. */
const ENTER_AT = 0.45;
const SNAP_POINTS = processSnapPoints();

/** Escala extra no mobile para compensar o ângulo mais frontal sem alterar a câmera testada. */
const MOBILE_SCENE_SCALE = 1.45;

function plateStyle(x: number, y: number, w: number, h: number, z: number, r = 16): CSSProperties {
  return {
    "--x": `${x}px`,
    "--y": `${y}px`,
    "--w": `${w}px`,
    "--h": `${h}px`,
    "--r": `${r}px`,
    "--zr": `${z}px`,
  } as CSSProperties;
}

function PlateEdges() {
  return (
    <>
      <i className="iso-pl__e" />
      <i className="iso-pl__e" />
      <i className="iso-pl__e" />
    </>
  );
}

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
  const uid = useId();
  const launchPathId = `${uid}-dl-path`;
  const cloudGradId = `${uid}-cloud-grad`;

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
      if (!iso || scenes.length !== 4 || !disc || !fill) return;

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
      beats
        .to(scenes[0], { autoAlpha: 1, "--sz": "0px", duration: 0.45, ease: "power2.out" }, 0.05)
        .to(scenes[0], { autoAlpha: 0, "--sz": "44px", duration: 0.3, ease: "power2.in" }, 1)
        .to(scenes[1], { autoAlpha: 1, "--sz": "0px", duration: 0.45, ease: "power2.out" }, 1.2)
        .to(scenes[1], { autoAlpha: 0, "--sz": "44px", duration: 0.3, ease: "power2.in" }, 2.1)
        .to(scenes[2], { autoAlpha: 1, "--sz": "0px", duration: 0.45, ease: "power2.out" }, 2.3)
        .to(scenes[2], { autoAlpha: 0, "--sz": "44px", duration: 0.3, ease: "power2.in" }, 3.1)
        .to(scenes[3], { autoAlpha: 1, "--sz": "0px", duration: 0.5, ease: "power2.out" }, 3.3);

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

            {/* Etapa 01: Conversa (feed estilo WhatsApp subindo) */}
            <div
              className={`pc-scene pc-scene--talk${stage === 0 ? " is-active" : ""}`}
              data-process-scene="talk"
            >
              <div className="pc-wa-base" />
              <div className="iso-pl pc-wa-plate" style={plateStyle(0, -6, 336, 250, 28, 18)}>
                <PlateEdges />
                <div className="iso-pl__face">
                  <div className="pc-wa-header">
                    <span className="pc-wa-avatar">BG</span>
                    <span className="pc-wa-title">{t(locale, "process.scene.chat.title")}</span>
                    <span className="pc-wa-status">
                      <i />
                      {t(locale, "process.scene.chat.online")}
                    </span>
                  </div>
                  <div className="pc-wa-feed">
                    <div className="pc-wa-messages">
                      <div className="pc-wa-track">
                        <div className="pc-wa-msg pc-wa-msg--in pc-wa-m1">
                          {t(locale, "process.scene.chat.m1")}
                          <span className="pc-wa-meta">10:02</span>
                        </div>
                        <div className="pc-wa-msg pc-wa-msg--out pc-wa-m2">
                          {t(locale, "process.scene.chat.m2")}
                          <span className="pc-wa-meta">
                            10:03 <span className="pc-wa-check">✓✓</span>
                          </span>
                        </div>
                        <div className="pc-wa-msg pc-wa-msg--in pc-wa-m3">
                          {t(locale, "process.scene.chat.m3")}
                          <span className="pc-wa-meta">10:04</span>
                        </div>
                        <div className="pc-wa-msg pc-wa-msg--ok pc-wa-m4">
                          {t(locale, "process.scene.chat.m4")}
                          <span className="pc-wa-meta">
                            10:05 <span className="pc-wa-check">✓✓</span>
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="pc-wa-typing-row">
                      <div className="pc-wa-typing-pill">
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Etapa 02: Desenho (canvas Figma com cursor e componentes) */}
            <div
              className={`pc-scene pc-scene--design${stage === 1 ? " is-active" : ""}`}
              data-process-scene="design"
            >
              <div className="iso-pl pc-fg-canvas" style={plateStyle(0, -4, 360, 246, 28, 18)}>
                <PlateEdges />
                <div className="iso-pl__face">
                  <div className="pc-fg-dotgrid" />
                  <div className="pc-fg-label">{t(locale, "process.scene.design.frame")}</div>
                  <div className="pc-fg-artboard">
                    <div className="pc-fg-nav" />
                    <div className="pc-fg-hero">
                      <div className="pc-fg-hero__l1" />
                      <div className="pc-fg-hero__l2" />
                      <div className="pc-fg-hero__cta" />
                      <i className="pc-fg-handle pc-fg-handle--tl" />
                      <i className="pc-fg-handle pc-fg-handle--tr" />
                      <i className="pc-fg-handle pc-fg-handle--bl" />
                      <i className="pc-fg-handle pc-fg-handle--br" />
                      <span className="pc-fg-dim">158 × 74</span>
                    </div>
                    <div className="pc-fg-guide">
                      <span>16</span>
                    </div>
                    <div className="pc-fg-comp">
                      <span className="pc-fg-comp__tag">
                        {t(locale, "process.scene.design.component")}
                      </span>
                      <div className="pc-fg-comp__dot" />
                      <div className="pc-fg-comp__bar" />
                      <div className="pc-fg-comp__bar pc-fg-comp__bar--s" />
                    </div>
                  </div>
                  <div className="pc-fg-cursor">
                    <svg width="16" height="18" viewBox="0 0 16 18" fill="none" aria-hidden="true">
                      <path
                        d="M1.5 1.5L6.5 16L9.2 10.2L15 7.5L1.5 1.5Z"
                        fill="#2b2eff"
                        stroke="#f6f5f0"
                        strokeWidth="1.4"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="pc-fg-cursor__tag">Bruno</span>
                  </div>
                </div>
              </div>
              <div className="iso-pl pc-fg-tokens" style={plateStyle(-120, -102, 146, 44, 74, 12)}>
                <PlateEdges />
                <div className="iso-pl__face">
                  <span className="pc-fg-sw" style={{ background: "#2b2eff" }} />
                  <span className="pc-fg-sw" style={{ background: "#d2ff4d" }} />
                  <span className="pc-fg-sw" style={{ background: "#f6f5f0" }} />
                  <span className="pc-fg-sw" style={{ background: "#ff5c3d" }} />
                </div>
              </div>
            </div>

            {/* Etapa 03: Código (editor digitando + UI reagindo + testes) */}
            <div
              className={`pc-scene pc-scene--code${stage === 2 ? " is-active" : ""}`}
              data-process-scene="code"
            >
              <div className="iso-pl pc-cd-preview" style={plateStyle(74, -40, 268, 170, 18, 16)}>
                <PlateEdges />
                <div className="iso-pl__face">
                  <div className="pc-cd-row">
                    <span className="pc-cd-btn">{t(locale, "process.scene.code.cta")}</span>
                    <span className="pc-cd-toggle" />
                    <span className="pc-cd-badge">{t(locale, "process.scene.code.ready")}</span>
                  </div>
                  <div className="pc-cd-input">{t(locale, "process.scene.code.input")}</div>
                  <div className="pc-cd-bar">
                    <i />
                  </div>
                </div>
              </div>
              <div className="iso-pl pc-code" style={plateStyle(-66, 36, 256, 176, 74, 16)}>
                <PlateEdges />
                <div className="iso-pl__face">
                  <div className="pc-code__bar">
                    <span className="pc-code__dot" />
                    <span className="pc-code__dot" />
                    <span className="pc-code__dot" />
                    <span className="pc-code__file">Interface.tsx</span>
                  </div>
                  <div className="pc-code__body">
                    <span className="pc-code__line pc-code__l1">
                      <span className="pc-code__l--tag">{"<Interface"}</span>
                    </span>
                    <span className="pc-code__line pc-code__l2">
                      {t(locale, "process.scene.state")}
                    </span>
                    <span className="pc-code__line pc-code__l3">
                      {t(locale, "process.scene.checks")}
                    </span>
                    <span className="pc-code__line pc-code__l4">
                      <span className="pc-code__l--tag">{"/>"}</span>
                      <span className="pc-code__caret" />
                    </span>
                    <span className="pc-code__ok">✓ {t(locale, "process.scene.passed")}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Etapa 04: Entrega (nuvem limpa + tracejado com pulso + site no ar) */}
            <div
              className={`pc-scene pc-scene--launch${stage === 3 ? " is-active" : ""}`}
              data-process-scene="launch"
            >
              <div className="pc-dl-shadow" />
              <div className="pc-dl-cloud">
                <div className="pc-dl-cloud__glow" />
                <svg
                  className="pc-dl-cloud__svg"
                  width="88"
                  height="56"
                  viewBox="0 0 84 54"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M22 46H63C71.28 46 78 39.28 78 31C78 23.22 72.07 16.83 64.48 16.08C61.96 7.36 53.9 1 44.36 1C33.04 1 23.85 9.93 23.38 21.14C15.58 21.74 9.5 28.27 9.5 36.1C9.5 41.68 14.98 46 22 46Z"
                    fill="#15172e"
                    stroke="#2b2eff"
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M22 46H63C71.28 46 78 39.28 78 31C78 23.22 72.07 16.83 64.48 16.08C61.96 7.36 53.9 1 44.36 1C33.04 1 23.85 9.93 23.38 21.14C15.58 21.74 9.5 28.27 9.5 36.1C9.5 41.68 14.98 46 22 46Z"
                    fill={`url(#${cloudGradId})`}
                    fillOpacity="0.35"
                  />
                  <g className="pc-dl-cloud__arrow">
                    <path
                      d="M44 34V20M44 20L38 26M44 20L50 26"
                      stroke="#d2ff4d"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                  <defs>
                    <linearGradient
                      id={cloudGradId}
                      x1="44"
                      y1="1"
                      x2="44"
                      y2="46"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop stopColor="#2b2eff" />
                      <stop offset="1" stopColor="#0b0c1f" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                </svg>
                <span className="pc-dl-cloud__tag">{t(locale, "process.scene.launch.cloud")}</span>
              </div>

              <svg className="pc-dl-route" viewBox="0 0 360 268" aria-hidden="true">
                <path
                  id={launchPathId}
                  className="pc-dl-route__rail"
                  d="M 68 166 C 68 100, 128 90, 178 90"
                />
                <path className="pc-dl-route__dash" d="M 68 166 C 68 100, 128 90, 178 90" />
                <circle cx="68" cy="166" r="4.5" fill="#0b0c1f" stroke="#d2ff4d" strokeWidth="2" />
                <circle cx="178" cy="90" r="4.5" fill="#d2ff4d" />
                <circle r="4.5" fill="#d2ff4d">
                  <animateMotion dur="1.7s" repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1">
                    <mpath href={`#${launchPathId}`} />
                  </animateMotion>
                </circle>
              </svg>

              <div className="iso-pl pc-dl-site" style={plateStyle(66, -38, 268, 172, 84, 16)}>
                <PlateEdges />
                <div className="iso-pl__face">
                  <div className="pc-dl-chrome">
                    <span className="pc-dl-dot" />
                    <span className="pc-dl-dot" />
                    <span className="pc-dl-dot" />
                    <span className="pc-dl-url">
                      <i />
                      brunoguimaraes.dev
                    </span>
                  </div>
                  <div className="pc-dl-page">
                    <div>
                      <div className="pc-dl-kicker">{t(locale, "process.scene.launch.kicker")}</div>
                      <div className="pc-dl-title">
                        {t(locale, "process.scene.launch.title_a")}
                        <br />
                        {t(locale, "process.scene.launch.title_b")}
                      </div>
                      <div className="pc-dl-lines">
                        <span style={{ width: "92%" }} />
                        <span style={{ width: "68%" }} />
                      </div>
                      <div className="pc-dl-cta" />
                    </div>
                    <div className="pc-dl-visual">
                      <div className="pc-dl-chart">
                        <span style={{ height: "34%" }} />
                        <span style={{ height: "56%" }} />
                        <span style={{ height: "48%" }} />
                        <span style={{ height: "78%" }} />
                        <span style={{ height: "100%" }} />
                      </div>
                      <div className="pc-dl-metric">100 · LCP 0.8s</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="iso-pl pc-dl-live" style={plateStyle(142, -114, 128, 34, 126, 17)}>
                <PlateEdges />
                <div className="iso-pl__face">
                  <span className="pc-dl-pulse" />
                  <span>{t(locale, "process.scene.launch.live")}</span>
                </div>
              </div>
            </div>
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
