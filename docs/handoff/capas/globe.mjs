// Gera CapaAtlas.dc.html: globo pontilhado (projeção ortográfica) com rotas.
// uso: node docs/handoff/capas/globe.mjs <land-110m.json> <saida.dc.html>
// Terra: https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json (Natural Earth 110m, TopoJSON).
// A saída é o CapaAtlas.dc.html do canvas; os paths do globo e das rotas saem prontos no SVG.
import { readFileSync, writeFileSync } from "node:fs";

const [, , landPath, outPath] = process.argv;
const topo = JSON.parse(readFileSync(landPath, "utf8"));
const { scale, translate } = topo.transform;
const arcs = topo.arcs.map((arc) => {
  let x = 0;
  let y = 0;
  return arc.map(([dx, dy]) => {
    x += dx;
    y += dy;
    return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
  });
});
const ring = (idx) => {
  const pts = [];
  for (const i of idx) {
    const a = i >= 0 ? arcs[i] : arcs[~i].slice().reverse();
    pts.push(...(pts.length ? a.slice(1) : a));
  }
  return pts;
};
const polys = [];
for (const g of topo.objects.land.geometries) {
  const list = g.type === "Polygon" ? [g.arcs] : g.arcs;
  for (const p of list) {
    const rings = p.map(ring);
    let minX = 180, maxX = -180, minY = 90, maxY = -90;
    for (const [x, y] of rings[0]) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    polys.push({ rings, minX, maxX, minY, maxY });
  }
}
const inRing = (r, x, y) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i];
    const [xj, yj] = r[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const isLand = (x, y) => {
  for (const p of polys) {
    if (x < p.minX || x > p.maxX || y < p.minY || y > p.maxY) continue;
    let c = false;
    for (const r of p.rings) if (inRing(r, x, y)) c = !c;
    if (c) return true;
  }
  return false;
};

const L0 = -38;
const P0 = -8;
const CX = 800;
const CY = 480;
const R = 410;
const rad = Math.PI / 180;
const view = ([lon, lat]) => {
  const l = (lon - L0) * rad;
  const p = lat * rad;
  const p0 = P0 * rad;
  return [
    Math.cos(p) * Math.sin(l),
    Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l),
    Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l),
  ];
};
const scr = ([x, y]) => [CX + R * x, CY - R * y];
const f1 = (n) => n.toFixed(1);

// pontos de terra em grade de latitude e longitude
const STEP = 1.7;
const buckets = ["", "", ""];
let count = 0;
for (let lat = -56; lat <= 80; lat += STEP) {
  const ls = STEP / Math.max(Math.cos(lat * rad), 0.25);
  const off = (Math.round(lat / STEP) % 2) * ls * 0.5;
  for (let lon = -180 + off; lon < 180; lon += ls) {
    const v = view([lon, lat]);
    if (v[2] < 0.06) continue;
    if (!isLand(lon, lat)) continue;
    const [sx, sy] = scr(v);
    const b = v[2] < 0.35 ? 0 : v[2] < 0.65 ? 1 : 2;
    buckets[b] += `M${f1(sx)} ${f1(sy)}h0`;
    count++;
  }
}

// rotas em arco: grande círculo levantado do chão
const arcPath = (a, b) => {
  const A = view(a);
  const B = view(b);
  const dot = A[0] * B[0] + A[1] * B[1] + A[2] * B[2];
  const w = Math.acos(Math.min(1, Math.max(-1, dot)));
  const h = 0.05 + 0.22 * (w / Math.PI) * 2;
  const N = 48;
  let d = "";
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const s1 = Math.sin((1 - t) * w) / Math.sin(w);
    const s2 = Math.sin(t * w) / Math.sin(w);
    const lift = 1 + h * Math.sin(Math.PI * t);
    const v = [0, 1, 2].map((k) => (s1 * A[k] + s2 * B[k]) * lift);
    const [sx, sy] = scr(v);
    d += `${i ? "L" : "M"}${f1(sx)} ${f1(sy)}`;
  }
  return d;
};

const RIO = [-43.2, -22.9];
const FL = [-80.2, 25.8];
const fromRio = [
  [-46.3, -24.0], [-48.5, -25.5], [-52.1, -32.0], [-56.2, -34.9], [-58.4, -34.6],
  [-38.5, -13.0], [-34.9, -8.1], [3.4, 6.4], [18.4, -33.9], [31.0, -29.9],
];
const fromFl = [
  [-95.3, 29.7], [-90.1, 29.95], [-81.1, 32.1], [-76.3, 36.9], [4.5, 51.9],
  [10.0, 53.5], [-9.1, 38.7], [-5.45, 36.1], RIO,
];
const ports = [...fromRio, ...fromFl.slice(0, -1)];
for (const p of ports) if (view(p)[2] <= 0) throw new Error(`porto escondido: ${p}`);

const rioArcs = fromRio.map((p) => arcPath(RIO, p));
const flArcs = fromFl.map((p) => arcPath(FL, p));
const portDots = ports.map((p) => { const [x, y] = scr(view(p)); return `M${f1(x)} ${f1(y)}h0`; }).join("");
const [rx, ry] = scr(view(RIO));
const [fx, fy] = scr(view(FL));

const tipW = 250;
const tipH = 86;
const tipX = Math.round(rx - 26 - tipW);
const tipY = Math.round(ry - 30 - tipH);

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Capa · Atlas Marine</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="ds/giro/tokens.css">
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anybody:wdth,wght@50..150,100..900&amp;family=Geist+Mono:wght@400;500&amp;display=swap">
<style>
body{margin:0}
.ca2-m{font-family:'Geist Mono',monospace}
.ca2-s{font-family:'Anybody',sans-serif}
</style>
</helmet>
<div style="width: {{w}}px; height: {{h}}px; overflow: hidden; background: #0B0C1F">
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" style="width: 100%; height: 100%; display: block" role="img" aria-label="Capa do Atlas Marine: globo pontilhado com os portos atendidos; o cursor para no Rio de Janeiro e as rotas saem dele">
  <defs>
    <radialGradient id="ca2-glow" cx="${CX}" cy="${CY}" r="${R + 90}" gradientUnits="userSpaceOnUse">
      <stop offset="0.78" stop-color="#2B2EFF" stop-opacity="0.34"></stop>
      <stop offset="1" stop-color="#2B2EFF" stop-opacity="0"></stop>
    </radialGradient>
    <radialGradient id="ca2-ball" cx="${CX - 110}" cy="${CY - 130}" r="${R + 120}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#1B1E44"></stop>
      <stop offset="1" stop-color="#0E1027"></stop>
    </radialGradient>
  </defs>
  <text x="80" y="80" class="ca2-m" style="font-size: 22px; fill: #9A9CC0">// 20 portos · 14 países</text>
  <text x="1520" y="930" class="ca2-m" style="font-size: 22px; fill: #9A9CC0; text-anchor: end">en · es · fr · pt</text>

  <circle cx="${CX}" cy="${CY}" r="${R + 90}" fill="url(#ca2-glow)"></circle>
  <circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#ca2-ball)" style="stroke: rgba(212,213,250,.22); stroke-width: 2"></circle>
  <g fill="none" style="stroke: #D4D5FA; stroke-width: 5; stroke-linecap: round">
    <path d="${buckets[0]}" opacity="0.3"></path>
    <path d="${buckets[1]}" opacity="0.5"></path>
    <path d="${buckets[2]}" opacity="0.68"></path>
  </g>

  <g fill="none" opacity="0.5" style="stroke: #E2A63B; stroke-width: 2.5; stroke-linecap: round">
${flArcs.map((d) => `    <path d="${d}"></path>`).join("\n")}
  </g>
  <g fill="none" style="stroke: #E2A63B; stroke-width: 3.5; stroke-linecap: round; stroke-dasharray: 1 1; stroke-dashoffset: {{f.off}}">
${rioArcs.map((d) => `    <path pathLength="1" d="${d}"></path>`).join("\n")}
  </g>
  <path d="${portDots}" fill="none" style="stroke: #E2A63B; stroke-width: 13; stroke-linecap: round"></path>
  <circle cx="${f1(fx)}" cy="${f1(fy)}" r="11" fill="#E2A63B"></circle>

  <circle cx="${f1(rx)}" cy="${f1(ry)}" r="28" fill="none" opacity="{{f.ring}}" style="stroke: rgba(246,245,240,.45); stroke-width: 3"></circle>
  <circle cx="${f1(rx)}" cy="${f1(ry)}" r="15" fill="#F6F5F0"></circle>

  <g opacity="{{f.tip}}">
    <rect x="${tipX}" y="${tipY}" width="${tipW}" height="${tipH}" rx="14" fill="#15172E" style="stroke: rgba(212,213,250,.28); stroke-width: 2"></rect>
    <text x="${tipX + 22}" y="${tipY + 38}" class="ca2-s" style="font-size: 24px; font-weight: 700; font-stretch: 105%; fill: #F6F5F0">Rio de Janeiro</text>
    <text x="${tipX + 22}" y="${tipY + 68}" class="ca2-m" style="font-size: 16px; letter-spacing: 0.04em; fill: #9A9CC0">BRRIO · 09:30 LT</text>
  </g>

  <path transform="{{f.cursor}}" d="M0 0 L0 40 L11 30 L18 46 L25 43 L18 28 L32 28 Z" fill="#F6F5F0" style="stroke: #0B0C1F; stroke-width: 3; stroke-linejoin: round"></path>

  <g transform="translate(1047 93) scale(0.7)">
    <circle cx="60" cy="60" r="44" fill="none" transform="{{f.arcRot}}" style="stroke: #D2FF4D; stroke-width: 13; stroke-linecap: round; stroke-dasharray: {{f.dash}}"></circle>
    <g opacity="{{f.eyes}}"><ellipse cx="46" cy="54" rx="6" ry="9" fill="#D2FF4D"></ellipse><ellipse cx="74" cy="54" rx="6" ry="9" fill="#D2FF4D"></ellipse></g>
    <path opacity="{{f.happy}}" d="M38 60 Q46 46 54 60 M66 60 Q74 46 82 60" fill="none" style="stroke: #D2FF4D; stroke-width: 7; stroke-linecap: round"></path>
  </g>

  <text x="800" y="930" class="ca2-m" style="font-size: 22px; fill: #9A9CC0; text-anchor: middle">// atlas marine solutions · flórida e rio, 4 idiomas</text>
</svg>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"frame":{"editor":"enum","options":[1,2,3],"default":3},"w":{"editor":"int","default":800},"h":{"editor":"int","default":500},"$preview":{"width":800,"height":500}}'>
class Component extends DCLogic {
  renderVals() {
    const F = {
      1: { off: 1, ring: 0, tip: 0, cursor: 'translate(${Math.round(rx + 250)} ${Math.round(ry + 150)})', arcRot: 'rotate(-62 60 60)', dash: '240 37', eyes: 1, happy: 0 },
      2: { off: 0.55, ring: 1, tip: 0, cursor: 'translate(${Math.round(rx + 40)} ${Math.round(ry + 40)})', arcRot: 'rotate(-90 60 60)', dash: '60 217', eyes: 1, happy: 0 },
      3: { off: 0, ring: 1, tip: 1, cursor: 'translate(${Math.round(rx + 8)} ${Math.round(ry + 8)})', arcRot: 'rotate(45 60 60)', dash: '70 207', eyes: 0, happy: 1 }
    };
    const n = Number(this.props.frame ?? 3);
    return { f: F[n] ?? F[3], w: this.props.w ?? 800, h: this.props.h ?? 500 };
  }
}
</script>
</body>
</html>
`;
writeFileSync(outPath, html);
console.log(JSON.stringify({ dots: count, bytes: html.length, rio: [rx, ry], fl: [fx, fy], tip: [tipX, tipY] }));
