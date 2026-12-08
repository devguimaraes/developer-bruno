// Converte em contorno (path) os textos das capas que usam a fonte do cliente, para a home não
// carregar Montserrat, Great Vibes, Space Grotesk nem DM Serif Display.
//
// Uso: node text-paths.mjs <pasta-das-fontes> <saida.json>
// A pasta precisa dos TTF estáticos do Google Fonts (css2 sem user agent devolve TTF):
//   montserrat-700.ttf, montserrat-900.ttf, greatvibes.ttf, spacegrotesk-500.ttf,
//   spacegrotesk-600.ttf, spacegrotesk-700.ttf, dmserif-italic.ttf
// Depende de opentype.js (1.3.4), instalado fora do projeto: npm i opentype.js@1.3.4
import fs from "node:fs";
import path from "node:path";
import opentype from "opentype.js";

const [dir, out] = process.argv.slice(2);
if (!dir || !out) {
  console.error("uso: node text-paths.mjs <pasta-das-fontes> <saida.json>");
  process.exit(1);
}

const fonts = {};
const font = name => {
  fonts[name] ??= opentype.loadSync(path.join(dir, `${name}.ttf`));
  return fonts[name];
};

// Posições e tamanhos copiados dos arquivos do canvas (versão 22), no viewBox 1600 × 1000.
// ls é o letter-spacing em em, como no CSS.
const TEXTS = [
  // Estúdio Entre
  { id: "entreEvento", f: "spacegrotesk-700", size: 21, x: 1180, y: 215, anchor: "middle", text: "+ Evento" },
  { id: "entreAgenda", f: "dmserif-italic", size: 76, x: 1260, y: 356, anchor: "end", text: "Agenda" },
  { id: "entreMes", f: "spacegrotesk-500", size: 21, x: 1260, y: 396, anchor: "end", text: "dezembro" },
  ...[
    ["SEG", 399.7],
    ["TER", 533.1],
    ["QUA", 666.6],
    ["QUI", 800],
    ["SEX", 933.4],
    ["DOM", 1200.3],
  ].map(([text, x]) => ({ id: `entreDia${text}`, f: "spacegrotesk-600", size: 18, ls: 0.08, x, y: 456, anchor: "middle", text })),
  { id: "entreDiaSAB", f: "spacegrotesk-700", size: 18, ls: 0.08, x: 1066.9, y: 456, anchor: "middle", text: "SÁB" },
  { id: "entreCardTitulo", f: "spacegrotesk-700", size: 23, x: 1025.1, y: 660, anchor: "start", text: "Oficina" },
  { id: "entreCardHora", f: "spacegrotesk-500", size: 17, x: 1025.1, y: 688, anchor: "start", text: "sáb · 14h" },
  // Movies Bremen
  { id: "moviesLogo", f: "montserrat-900", size: 29, x: 320, y: 198, anchor: "start", text: "MOVIES" },
  ...[
    ["KABINEN", 608],
    ["ANGEBOTE", 728],
    ["EVENTS", 860],
    ["KONTAKT", 962],
  ].map(([text, x]) => ({ id: `moviesNav${text}`, f: "montserrat-700", size: 17, ls: 0.06, x, y: 193, anchor: "start", text })),
  { id: "moviesBairro", f: "montserrat-700", size: 18, ls: 0.35, x: 800, y: 339, anchor: "middle", text: "BREMEN // MITTE" },
  { id: "moviesTitulo", f: "montserrat-900", size: 180, ls: -0.01, x: 800, y: 512, anchor: "middle", text: "MOVIES" },
  { id: "moviesEvent", f: "greatvibes", size: 125, x: 860, y: 608, anchor: "middle", text: "Event House" },
];

// Mesma conta do navegador: avanço com kerning e letter-spacing depois de cada letra, inclusive
// a última, e o text-anchor usa essa largura.
function layout({ f, size, ls = 0, text }) {
  const fnt = font(f);
  const scale = size / fnt.unitsPerEm;
  const glyphs = fnt.stringToGlyphs(text);
  const placed = [];
  let x = 0;
  glyphs.forEach((glyph, i) => {
    placed.push({ glyph, x });
    x += glyph.advanceWidth * scale + ls * size;
    const next = glyphs[i + 1];
    if (next) x += fnt.getKerningValue(glyph, next) * scale;
  });
  return { placed, width: x, fnt };
}

const result = {};
for (const spec of TEXTS) {
  const { placed, width } = layout(spec);
  const shift = spec.anchor === "middle" ? width / 2 : spec.anchor === "end" ? width : 0;
  const d = placed
    .map(({ glyph, x }) => glyph.getPath(spec.x - shift + x, spec.y, spec.size).toPathData(spec.size >= 60 ? 1 : 0))
    .join("");
  result[spec.id] = d;
}

fs.writeFileSync(out, `${JSON.stringify(result, null, 1)}\n`);
for (const [id, d] of Object.entries(result)) console.log(id.padEnd(18), d.length);
