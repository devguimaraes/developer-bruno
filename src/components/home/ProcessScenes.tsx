import { type CSSProperties, useId } from "react";
import { type Locale, t } from "@/lib/i18n";

interface ProcessSceneProps {
  locale: Locale;
  /** A etapa desta cena é a atual. */
  active: boolean;
}

/** Contorno da nuvem da entrega: um traço por baixo e o brilho em degradê por cima. */
const CLOUD_PATH =
  "M22 46H63C71.28 46 78 39.28 78 31C78 23.22 72.07 16.83 64.48 16.08C61.96 7.36 53.9 1 44.36 1C33.04 1 23.85 9.93 23.38 21.14C15.58 21.74 9.5 28.27 9.5 36.1C9.5 41.68 14.98 46 22 46Z";
/** Rota da nuvem até o site: o trilho, o tracejado e o caminho do pulso. */
const ROUTE_PATH = "M 68 166 C 68 100, 128 90, 178 90";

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

function sceneClass(name: string, active: boolean) {
  return `pc-scene pc-scene--${name}${active ? " is-active" : ""}`;
}

/** Etapa 01: Conversa (feed estilo WhatsApp subindo). */
export function ProcessTalkScene({ locale, active }: ProcessSceneProps) {
  return (
    <div className={sceneClass("talk", active)} data-process-scene="talk">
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
  );
}

/** Etapa 02: Desenho (canvas Figma com cursor e componentes). */
export function ProcessDesignScene({ locale, active }: ProcessSceneProps) {
  return (
    <div className={sceneClass("design", active)} data-process-scene="design">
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
              <span className="pc-fg-comp__tag">{t(locale, "process.scene.design.component")}</span>
              <div className="pc-fg-comp__dot" />
              <div className="pc-fg-comp__bar" />
              <div className="pc-fg-comp__bar pc-fg-comp__bar--s" />
            </div>
          </div>
          <div className="pc-fg-cursor">
            <svg width="16" height="18" viewBox="0 0 16 18" fill="none" aria-hidden="true">
              <path
                d="M1.5 1.5L6.5 16L9.2 10.2L15 7.5L1.5 1.5Z"
                style={{ fill: "var(--azul-sinal)", stroke: "var(--papel)" }}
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
          <span className="pc-fg-sw" style={{ background: "var(--azul-sinal)" }} />
          <span className="pc-fg-sw" style={{ background: "var(--lima)" }} />
          <span className="pc-fg-sw" style={{ background: "var(--papel)" }} />
          <span className="pc-fg-sw" style={{ background: "var(--coral)" }} />
        </div>
      </div>
    </div>
  );
}

/** Etapa 03: Código (editor digitando + UI reagindo + testes). */
export function ProcessCodeScene({ locale, active }: ProcessSceneProps) {
  return (
    <div className={sceneClass("code", active)} data-process-scene="code">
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
            <span className="pc-code__line pc-code__l2">{t(locale, "process.scene.state")}</span>
            <span className="pc-code__line pc-code__l3">{t(locale, "process.scene.checks")}</span>
            <span className="pc-code__line pc-code__l4">
              <span className="pc-code__l--tag">{"/>"}</span>
              <span className="pc-code__caret" />
            </span>
            <span className="pc-code__ok">✓ {t(locale, "process.scene.passed")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Etapa 04: Entrega (nuvem limpa + tracejado com pulso + site no ar). */
export function ProcessLaunchScene({ locale, active }: ProcessSceneProps) {
  const uid = useId();
  const routeId = `${uid}-dl-path`;
  const cloudGradId = `${uid}-cloud-grad`;

  return (
    <div className={sceneClass("launch", active)} data-process-scene="launch">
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
            d={CLOUD_PATH}
            style={{ fill: "var(--tinta-2)", stroke: "var(--azul-sinal)" }}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d={CLOUD_PATH} fill={`url(#${cloudGradId})`} fillOpacity="0.35" />
          <g className="pc-dl-cloud__arrow">
            <path
              d="M44 34V20M44 20L38 26M44 20L50 26"
              style={{ stroke: "var(--lima)" }}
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
              <stop style={{ stopColor: "var(--azul-sinal)" }} />
              <stop offset="1" style={{ stopColor: "var(--tinta)" }} stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
        <span className="pc-dl-cloud__tag">{t(locale, "process.scene.launch.cloud")}</span>
      </div>

      <svg className="pc-dl-route" viewBox="0 0 360 268" aria-hidden="true">
        <path id={routeId} className="pc-dl-route__rail" d={ROUTE_PATH} />
        <path className="pc-dl-route__dash" d={ROUTE_PATH} />
        <circle
          cx="68"
          cy="166"
          r="4.5"
          style={{ fill: "var(--tinta)", stroke: "var(--lima)" }}
          strokeWidth="2"
        />
        <circle cx="178" cy="90" r="4.5" style={{ fill: "var(--lima)" }} />
        <circle r="4.5" style={{ fill: "var(--lima)" }}>
          <animateMotion dur="1.7s" repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1">
            <mpath href={`#${routeId}`} />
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
  );
}
