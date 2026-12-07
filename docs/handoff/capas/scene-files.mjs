// Monta as camadas paradas das capas (public/capas/*-cena.svg) a partir dos arquivos do canvas
// (versão 22) e dos contornos de text-paths.mjs. O que o gesto mexe, o Giro e os textos que trocam
// com o idioma ficam nos componentes de src/components/projects/covers/.
//
// Uso: node scene-files.mjs <pasta-project-do-canvas> <text-paths.json> <saida>
// Os arquivos de saída não têm <text>: dentro de <image> o SVG não enxerga as fontes da página.
import fs from "node:fs";
import path from "node:path";

const [canvasDir, textsFile, outDir] = process.argv.slice(2);
if (!canvasDir || !textsFile || !outDir) {
  console.error("uso: node scene-files.mjs <pasta-project-do-canvas> <text-paths.json> <saida>");
  process.exit(1);
}

const T = JSON.parse(fs.readFileSync(textsFile, "utf8"));
const read = name => fs.readFileSync(path.join(canvasDir, name), "utf8");

/** Primeiro trecho que começa em `start` e termina no `end` seguinte, inclusive. */
function slice(src, start, end) {
  const a = src.indexOf(start);
  if (a < 0) throw new Error(`não achei: ${start.slice(0, 60)}`);
  const b = src.indexOf(end, a + start.length);
  if (b < 0) throw new Error(`não achei o fim de: ${start.slice(0, 60)}`);
  return src.slice(a, b + end.length);
}

const svg = (body, defs = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000">${defs ? `<defs>${defs}</defs>` : ""}${body}</svg>\n`;

const dots = (id, fill, opacity) =>
  `<pattern id="${id}" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="2" fill="${fill}" opacity="${opacity}"/></pattern>`;

// Os arquivos do canvas usam style="..." e fechamento explícito; aqui o SVG fica enxuto.
const tidy = s =>
  s
    .replace(/<(rect|circle|path|ellipse)([^>]*)><\/\1>/g, "<$1$2/>")
    .replace(/\s*\n\s*/g, "")
    .replace(/ style="fill-rule: evenodd"/g, ' fill-rule="evenodd"');

function entre() {
  const src = read("CapaEntre.dc.html");
  const letreiro = slice(src, '<g transform="translate(340 178)', "</g>");
  const colunas = slice(src, '<rect x="340" y="474"', '<rect x="1013.1" y="620"').replace(
    /<rect x="1013\.1" y="620"$/,
    ""
  );
  const dia = (id, fill) => `<path d="${T[id]}" fill="${fill}"/>`;
  const body = [
    '<rect width="1600" height="1000" fill="url(#d)"/>',
    '<rect x="200" y="128" width="1200" height="744" rx="32" fill="#EC6838"/>',
    letreiro,
    '<rect x="1100" y="180" width="160" height="54" rx="27" fill="#B9E4EB"/>',
    dia("entreEvento", "#3D1020"),
    dia("entreAgenda", "#B9E4EB"),
    dia("entreMes", "#F0EDE8"),
    ...["SEG", "TER", "QUA", "QUI", "SEX", "DOM"].map(d => dia(`entreDia${d}`, "#B9E4EB")),
    dia("entreDiaSAB", "#F0EDE8"),
    colunas,
  ].join("");
  return svg(tidy(body), dots("d", "#F6F5F0", 0.16));
}

function atlas() {
  const src = read("CapaAtlas.dc.html");
  const defs = slice(src, '<radialGradient id="ca2-glow"', "</radialGradient>") +
    slice(src, '<radialGradient id="ca2-ball"', "</radialGradient>");
  const glow = slice(src, '<circle cx="800" cy="480" r="500"', "</circle>");
  const ball = slice(src, '<circle cx="800" cy="480" r="410"', "</circle>");
  const terra = slice(src, '<g fill="none" style="stroke: #D4D5FA', "</g>");
  const rotasFlorida = slice(src, '<g fill="none" opacity="0.5" style="stroke: #E2A63B', "</g>");
  const portos = slice(src, '<path d="M745.9 593.6h0', "</path>");
  const florida = slice(src, '<circle cx="552.0" cy="265.2" r="11"', "</circle>");
  const body = [glow, ball, terra, rotasFlorida, portos, florida].join("")
    .replace(/ca2-glow/g, "g")
    .replace(/ca2-ball/g, "b")
    // style="stroke: X; stroke-width: N; stroke-linecap: round" vira atributos.
    .replace(/ style="([^"]*)"/g, (_, css) =>
      css
        .split(";")
        .map(rule => rule.trim())
        .filter(Boolean)
        .map(rule => {
          const [k, v] = rule.split(":").map(part => part.trim());
          return ` ${k}="${v}"`;
        })
        .join("")
    );
  return svg(tidy(body), tidy(defs.replace(/ca2-glow/g, "g").replace(/ca2-ball/g, "b")));
}

function movies() {
  const src = read("CapaMovies.dc.html");
  const faixas = slice(src, '<g opacity="0.5">', "</g>");
  const neon = slice(src, '<filter id="cv-neon"', "</filter>").replace("cv-neon", "n");
  const extrusao = [12, 9.6, 7.2, 4.8, 2.4]
    .map(o => `<use href="#m" x="${o}" y="${o}" fill="#1A2466"/>`)
    .join("");
  const body = [
    '<rect width="1600" height="1000" fill="url(#d)"/>',
    '<rect x="200" y="128" width="1200" height="744" rx="32" fill="#0B0C1F"/>',
    `<g clip-path="url(#p)">${faixas}<rect x="200" y="236" width="1200" height="636" fill="#0B0C1F" opacity="0.35"/></g>`,
    `<path d="${T.moviesLogo}" fill="#F6F5F0"/>`,
    `<path d="${["KABINEN", "ANGEBOTE", "EVENTS", "KONTAKT"].map(n => T[`moviesNav${n}`]).join("")}" fill="#C9CAE9"/>`,
    '<path d="M200 236 H1400" stroke="rgba(246,245,240,.1)" stroke-width="2"/>',
    '<path d="M632 332 H704 M896 332 H968" stroke="#FF7A2F" stroke-width="2.4"/>',
    `<path d="${T.moviesBairro}" fill="#FF7A2F"/>`,
    extrusao,
    '<use href="#m" fill="#EEF0FF"/>',
    `<path d="${T.moviesEvent}" transform="rotate(-5 860 608)" filter="url(#n)" fill="#FFD9A8" stroke="#FF8A3D" stroke-width="1.8"/>`,
  ].join("");
  const defs =
    dots("d", "#F6F5F0", 0.16) +
    '<clipPath id="p"><rect x="200" y="128" width="1200" height="744" rx="32"/></clipPath>' +
    neon +
    `<path id="m" d="${T.moviesTitulo}"/>`;
  return svg(tidy(body), tidy(defs));
}

fs.mkdirSync(outDir, { recursive: true });
for (const [name, build] of [
  ["entre-cena.svg", entre],
  ["atlas-cena.svg", atlas],
  ["movies-cena.svg", movies],
]) {
  const out = build();
  if (out.includes("<text")) throw new Error(`${name} tem <text>`);
  if (out.includes("{{")) throw new Error(`${name} tem marcação do canvas`);
  fs.writeFileSync(path.join(outDir, name), out);
  console.log(name.padEnd(16), out.length);
}
