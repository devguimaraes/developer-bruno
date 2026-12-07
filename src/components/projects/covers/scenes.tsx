import type { Locale } from "@/lib/i18n";
import { coverCopy } from "./copy";
import { CoverCursor, CoverGiro, CoverLabels, PerFrame } from "./CoverParts";
import { ATLAS_RIO_ROUTES, ENTRE_CARD_TIME, ENTRE_CARD_TITLE, ENTRE_KEY } from "./paths";

// Cenas das capas, portadas do canvas "Capas dos projetos" (rodada 2, versão 22), no viewBox
// 1600 × 1000. A parte parada do Entre, do Atlas e do Movies vem de public/capas/*-cena.svg
// (docs/handoff/capas/scene-files.mjs); aqui fica o que o gesto mexe, o Giro e os textos que trocam
// com o idioma. Os valores de cada quadro estão em src/styles/giro-capas.css.

interface SceneProps {
  locale: Locale;
}

const SCENE = { x: 0, y: 0, width: 1600, height: 1000 } as const;

export function EntreScene({ locale }: SceneProps) {
  const copy = coverCopy["estudio-entre"];
  return (
    <>
      <image href="/capas/entre-cena.svg" {...SCENE} />
      <CoverLabels
        top="// agenda.tsx"
        bottom="sanity → astro"
        caption={copy.caption[locale]}
        color="#D4D5FA"
      />
      <rect
        className="ce-slot"
        x="1013.1"
        y="620"
        width="107.4"
        height="160"
        rx="14"
        fill="none"
        stroke="#B9E4EB"
        strokeWidth="2.5"
        strokeDasharray="8 8"
      />
      <g className="ce-card">
        <rect
          className="ce-lift"
          x="1023.1"
          y="630"
          width="107.4"
          height="160"
          rx="14"
          fill="rgba(61,16,32,.4)"
        />
        <rect x="1013.1" y="620" width="107.4" height="160" rx="14" fill="#B9E4EB" />
        <path d={ENTRE_CARD_TITLE} fill="#3D1020" />
        <path d={ENTRE_CARD_TIME} fill="#3D1020" opacity="0.75" />
        <path
          transform="translate(1025.1 742) scale(0.13125)"
          d={ENTRE_KEY}
          fill="#3D1020"
          fillRule="evenodd"
        />
      </g>
      <g className="ce-sel" fill="#F6F5F0" stroke="#2B2EFF" strokeWidth="2.5">
        <rect x="1005.1" y="612" width="123.4" height="176" fill="none" />
        <rect x="999.1" y="606" width="12" height="12" />
        <rect x="1122.5" y="606" width="12" height="12" />
        <rect x="999.1" y="782" width="12" height="12" />
        <rect x="1122.5" y="782" width="12" height="12" />
      </g>
      <CoverCursor />
      <CoverGiro x={1180} y={46} color="#D2FF4D" />
    </>
  );
}

export function AtlasScene({ locale }: SceneProps) {
  const copy = coverCopy["atlas-marine-solutions"];
  return (
    <>
      <image href="/capas/atlas-cena.svg" {...SCENE} />
      <CoverLabels
        top={copy.top[locale]}
        bottom="en · es · fr · pt"
        caption={copy.caption[locale]}
        color="#9A9CC0"
      />
      <g
        className="ca-routes"
        fill="none"
        stroke="#E2A63B"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray="1 1"
      >
        {ATLAS_RIO_ROUTES.map(d => (
          <path key={d.slice(0, 40)} pathLength={1} d={d} />
        ))}
      </g>
      <circle
        className="ca-ring"
        cx="765.8"
        cy="585.6"
        r="28"
        fill="none"
        stroke="rgba(246,245,240,.45)"
        strokeWidth="3"
      />
      <circle cx="765.8" cy="585.6" r="15" fill="#F6F5F0" />
      <g className="ca-tip">
        <rect
          x="490"
          y="470"
          width="250"
          height="86"
          rx="14"
          fill="#15172E"
          stroke="rgba(212,213,250,.28)"
          strokeWidth="2"
        />
        <text
          className="capa-sans"
          x="512"
          y="508"
          fontSize="24"
          fontWeight="700"
          fontStretch="105%"
          fill="#F6F5F0"
        >
          Rio de Janeiro
        </text>
        <text
          className="capa-mono"
          x="512"
          y="538"
          fontSize="16"
          letterSpacing="0.04em"
          fill="#9A9CC0"
        >
          BRRIO · 09:30 LT
        </text>
      </g>
      <CoverCursor dark={false} />
      <CoverGiro x={1047} y={93} color="#D2FF4D" />
    </>
  );
}

const RINGS = [1040, 1140, 1240] as const;
const RING_NAMES = ["LCP", "INP", "CLS"] as const;

export function MultiScene({ locale }: SceneProps) {
  const copy = coverCopy["agencia-multi-br"];
  return (
    <>
      <defs>
        <pattern id="cm-dots" width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="2" fill="#0B0C1F" opacity="0.1" />
        </pattern>
        <clipPath id="cm-win">
          <rect x="200" y="128" width="1040" height="702" rx="28" />
        </clipPath>
      </defs>
      <rect width="1600" height="1000" fill="url(#cm-dots)" />
      <CoverLabels
        top="// lighthouse"
        bottom="next.js"
        caption={copy.caption[locale]}
        color="#5B5E78"
      />

      <rect x="214" y="142" width="1040" height="702" rx="28" fill="rgba(11,12,31,.1)" />
      <g clipPath="url(#cm-win)">
        <rect x="200" y="128" width="1040" height="52" fill="#FBFAF6" />
        <image
          href="/agencia-multi-br.webp"
          x="200"
          y="180"
          width="1040"
          height="650"
          preserveAspectRatio="xMidYMin slice"
        />
      </g>
      <rect
        x="200"
        y="128"
        width="1040"
        height="702"
        rx="28"
        fill="none"
        stroke="rgba(11,12,31,.16)"
        strokeWidth="2"
      />
      <path d="M200 180 H1240" stroke="rgba(11,12,31,.1)" strokeWidth="2" />
      <g fill="#D6D4CB">
        <circle cx="232" cy="154" r="7" />
        <circle cx="256" cy="154" r="7" />
        <circle cx="280" cy="154" r="7" />
      </g>
      <rect x="570" y="139" width="300" height="30" rx="15" fill="#F0EEE7" />
      <text className="capa-mono" x="720" y="159" fontSize="15" fill="#5B5E78" textAnchor="middle">
        agenciamultibr.com
      </text>

      <rect x="982" y="512" width="340" height="372" rx="26" fill="rgba(11,12,31,.16)" />
      <rect x="970" y="500" width="340" height="372" rx="26" fill="#0B0C1F" />
      <text className="capa-mono" x="996" y="546" fontSize="15" fill="#9A9CC0">
        {"// core web vitals"}
      </text>
      <rect x="1206" y="520" width="80" height="40" rx="20" fill="#D2FF4D" />
      <text
        className="capa-sans"
        x="1246"
        y="546"
        fontSize="16"
        fontWeight="600"
        fill="#0B0C1F"
        textAnchor="middle"
      >
        {copy.run[locale]}
      </text>
      {RINGS.map((cx, i) => (
        <g key={cx}>
          <circle
            cx={cx}
            cy="650"
            r="36"
            fill="none"
            stroke="rgba(246,245,240,.12)"
            strokeWidth="11"
          />
          <circle
            className={`cm-ring cm-ring--${i + 1}`}
            cx={cx}
            cy="650"
            r="36"
            fill="none"
            transform={`rotate(-90 ${cx} 650)`}
            stroke="#D2FF4D"
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray="227 227"
          />
          <text
            className="capa-mono"
            x={cx}
            y="722"
            fontSize="16"
            fill="#F6F5F0"
            textAnchor="middle"
          >
            {RING_NAMES[i]}
          </text>
        </g>
      ))}
      <g className="capa-mono" fontSize="14" textAnchor="middle">
        <PerFrame
          frames={[
            ["–", "#9A9CC0"],
            ["…", "#9A9CC0"],
            [copy.good[locale], "#D2FF4D"],
          ].map(([label, fill]) =>
            RINGS.map(cx => (
              <text key={cx} x={cx} y="655" fill={fill}>
                {label}
              </text>
            ))
          )}
        />
      </g>
      <rect x="996" y="766" width="290" height="50" rx="25" fill="#15172E" />
      <circle className="cm-dot" cx="1022" cy="791" r="6" />
      <g className="capa-mono" fontSize="16" fill="#F6F5F0">
        <PerFrame
          frames={copy.status[locale].map(status => (
            <text key={status} x="1040" y="797">
              {status}
            </text>
          ))}
        />
      </g>
      <CoverCursor />
      <CoverGiro x={1130} y={46} color="#2B2EFF" />
    </>
  );
}

export function MoviesScene({ locale }: SceneProps) {
  const copy = coverCopy["movies-bremen"];
  return (
    <>
      <image href="/capas/movies-cena.svg" {...SCENE} />
      <CoverLabels
        top="// altersverifizierung"
        bottom="de · en"
        caption={copy.caption[locale]}
        color="#D4D5FA"
      />
      <rect
        x="1136"
        y="164"
        width="144"
        height="48"
        rx="24"
        fill="#0B0C1F"
        stroke="rgba(246,245,240,.18)"
        strokeWidth="2"
      />
      <rect x="1141" y="169" width="67" height="38" rx="19" fill="#D2FF4D" />
      <g className="capa-mono" fontSize="18" textAnchor="middle">
        <text x="1174" y="194" fill="#0B0C1F">
          DE
        </text>
        <text x="1244" y="194" fill="#F6F5F0">
          EN
        </text>
      </g>

      <g className="cv-ok">
        <rect x="320" y="768" width="300" height="52" rx="26" fill="#0B0C1F" />
        <circle cx="349" cy="794" r="7" fill="#D2FF4D" />
        <text className="capa-mono" x="370" y="801" fontSize="19" fill="#F6F5F0">
          Zugang bestätigt
        </text>
      </g>

      <rect className="cv-dim" x="200" y="128" width="1200" height="744" rx="32" fill="#0B0C1F" />
      <g className="cv-dlg">
        <rect x="524" y="260" width="552" height="480" rx="28" fill="#F6F5F0" />
        <text className="capa-mono" x="572" y="320" fontSize="19" fill="#5B5E78">
          {"// 18+"}
        </text>
        <text
          className="capa-sans"
          x="572"
          y="380"
          fontSize="38"
          fontWeight="900"
          fontStretch="108%"
          letterSpacing="-0.02em"
          fill="#0B0C1F"
        >
          Altersverifizierung
        </text>
        <g className="capa-sans" fontSize="23" fontWeight="450" fill="#5B5E78">
          <text x="572" y="435">
            Der Zugang ist auf Gäste
          </text>
          <text x="572" y="466">
            über 18 Jahre beschränkt.
          </text>
        </g>
        <rect className="cv-btn" x="572" y="519" width="456" height="67" rx="33.5" />
        <text
          className="capa-sans"
          x="800"
          y="561"
          fontSize="23"
          fontWeight="600"
          fontStretch="110%"
          fill="#F6F5F0"
          textAnchor="middle"
        >
          Standort betreten (+18)
        </text>
        <text
          className="capa-mono"
          x="800"
          y="654"
          fontSize="19"
          fill="#5B5E78"
          textAnchor="middle"
        >
          Verlassen
        </text>
      </g>
      <CoverCursor />
      <CoverGiro x={1180} y={46} color="#D2FF4D" />
    </>
  );
}

export function DanilaScene({ locale }: SceneProps) {
  const copy = coverCopy["danila-rizo-palmieri"];
  return (
    <>
      <defs>
        <pattern id="cd-dots" width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="2" fill="#F6F5F0" opacity="0.08" />
        </pattern>
        <clipPath id="cd-photo">
          <rect x="200" y="128" width="1040" height="744" rx="32" />
        </clipPath>
      </defs>
      <rect width="1600" height="1000" fill="url(#cd-dots)" />
      <CoverLabels
        top="// fuso.ts"
        bottom="brt · et"
        caption={copy.caption[locale]}
        color="#9A9CC0"
      />
      <g clipPath="url(#cd-photo)">
        <image
          href="/banner-danila-rizo.webp"
          x="200"
          y="128"
          width="1040"
          height="744"
          preserveAspectRatio="xMidYMid slice"
        />
      </g>

      <rect x="1002" y="484" width="320" height="400" rx="26" fill="rgba(0,0,0,.35)" />
      <rect
        x="990"
        y="472"
        width="320"
        height="400"
        rx="26"
        fill="#0B0C1F"
        stroke="rgba(246,245,240,.14)"
        strokeWidth="2"
      />
      <g className="capa-mono" fontSize="15">
        <text x="1014" y="514" fill="#9A9CC0">
          {copy.book[locale]}
        </text>
        <text x="1284" y="556" fill="#F6F5F0" textAnchor="end">
          {copy.brasilia[locale]}
        </text>
        <text x="1284" y="652" fill="#F6F5F0" textAnchor="end">
          {copy.newYork[locale]}
        </text>
      </g>
      <rect x="1014" y="570" width="270" height="36" rx="18" fill="#15172E" />
      <rect x="1071.9" y="570" width="173.6" height="36" rx="18" fill="rgba(210,255,77,.18)" />
      <rect x="1014" y="666" width="270" height="36" rx="18" fill="#15172E" />
      <rect x="1110.4" y="666" width="173.6" height="36" rx="18" fill="rgba(210,255,77,.18)" />
      <g className="cd-win" fill="#D2FF4D">
        <rect x="1110.4" y="570" width="135" height="36" rx="18" opacity="0.55" />
        <rect x="1110.4" y="666" width="135" height="36" rx="18" opacity="0.55" />
      </g>

      <g className="cd-knob">
        <path d="M0 562 V710" stroke="#F6F5F0" strokeWidth="2.5" />
        <rect
          x="-12"
          y="624"
          width="24"
          height="24"
          rx="12"
          fill="#D2FF4D"
          stroke="#0B0C1F"
          strokeWidth="2.5"
        />
        <g className="capa-mono" fontSize="14" fill="#F6F5F0">
          <PerFrame
            frames={copy.hours[locale].map(([br, us]) => (
              <g key={br}>
                <text x="10" y="594">
                  {br}
                </text>
                <text x="10" y="690">
                  {us}
                </text>
              </g>
            ))}
          />
        </g>
        <path
          transform="translate(4 640) scale(0.85)"
          d="M0 0 L0 40 L11 30 L18 46 L25 43 L18 28 L32 28 Z"
          fill="#F6F5F0"
          stroke="#0B0C1F"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </g>

      <rect x="1014" y="730" width="270" height="40" rx="20" fill="#15172E" />
      <circle className="cd-dot" cx="1034" cy="750" r="5" />
      <g className="capa-mono" fontSize="14" fill="#F6F5F0">
        <PerFrame
          frames={copy.status[locale].map(status => (
            <text key={status} x="1050" y="755">
              {status}
            </text>
          ))}
        />
      </g>
      <g className="cd-btn">
        <rect x="1014" y="784" width="270" height="44" rx="22" fill="#D2FF4D" />
        <text
          className="capa-sans"
          x="1149"
          y="812"
          fontSize="17"
          fontWeight="600"
          fontStretch="110%"
          fill="#0B0C1F"
          textAnchor="middle"
        >
          {copy.cta[locale]}
        </text>
      </g>
      <CoverGiro x={1130} y={46} color="#D2FF4D" />
    </>
  );
}
