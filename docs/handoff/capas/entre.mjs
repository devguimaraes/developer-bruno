// Gera CapaEntre.dc.html com a marca vetorizada (trace.json) sobre a agenda.
// uso: node docs/handoff/capas/entre.mjs <estudio-entre-trace.json> <saida.dc.html>
// A saída é o CapaEntre.dc.html do canvas.
import { readFileSync, writeFileSync } from "node:fs";

const [, , tracePath, outPath] = process.argv;
const t = JSON.parse(readFileSync(tracePath, "utf8"));
const LX = 340;
const LY = 178;
const LW = 380;
const minX = Math.min(t.key.x, t.word.x);
const minY = t.key.y;
const s = LW / (Math.max(t.key.x + t.key.w, t.word.x + t.word.w) - minX);
const r2 = (n) => Math.round(n * 100) / 100;
const lockup = `<g transform="translate(${LX} ${LY}) scale(${r2(s * 1000) / 1000})" fill="#B9E4EB" style="fill-rule: evenodd">
    <path transform="translate(${r2(t.key.x - minX)} ${r2(t.key.y - minY)})" d="${t.key.d}"></path>
    <path transform="translate(${r2(t.word.x - minX)} ${r2(t.word.y - minY)})" d="${t.word.d}"></path>
  </g>`;
const ks = 70 / t.key.w;
const cardKey = (x, y) => `<path transform="translate(${x} ${y}) scale(${r2(ks * 1000) / 1000})" fill="#3D1020" style="fill-rule: evenodd" d="${t.key.d}"></path>`;

const X0 = 340;
const GAP = 14;
const CW = (920 - GAP * 6) / 7;
const col = (i) => X0 + i * (CW + GAP);
const days = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"];
const busy = [[0, 690, 790], [1, 500, 590], [3, 600, 730], [6, 500, 600]];
const f1 = (n) => Math.round(n * 10) / 10;

const cols = days.map((_, i) => `<rect x="${f1(col(i))}" y="474" width="${f1(CW)}" height="360" rx="18" fill="rgba(61,16,32,.14)"></rect>`).join("");
const labels = days.map((d, i) => `<text x="${f1(col(i) + CW / 2)}" y="456"${i === 5 ? ' style="fill: #F0EDE8; font-weight: 700"' : ""}>${d}</text>`).join("");
const events = busy.map(([i, y0, y1]) => `<rect x="${f1(col(i) + 6)}" y="${y0}" width="${f1(CW - 12)}" height="${y1 - y0}" rx="12" fill="rgba(240,237,232,.22)"></rect><path d="M${f1(col(i) + 18)} ${y0 + 22} H${f1(col(i) + CW - 30)}" style="stroke: rgba(240,237,232,.5); stroke-width: 7; stroke-linecap: round"></path>`).join("\n  ");

const SX = f1(col(5) + 6);
const SW = f1(CW - 12);
const SY = 620;
const SH = 160;
const cx = f1(SX + SW / 2);
const cy = SY + SH / 2;

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Capa · Estúdio Entre</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="ds/giro/tokens.css">
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anybody:wdth,wght@50..150,100..900&amp;family=Geist+Mono:wght@400;500&amp;family=Space+Grotesk:wght@500;600;700&amp;family=DM+Serif+Display:ital@1&amp;display=swap">
<style>
body{margin:0}
.ce-m{font-family:'Geist Mono',monospace}
.ce-g{font-family:'Space Grotesk',sans-serif}
.ce-d{font-family:'DM Serif Display',serif;font-style:italic}
</style>
</helmet>
<div style="width: {{w}}px; height: {{h}}px; overflow: hidden; background: #2B2EFF">
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" style="width: 100%; height: 100%; display: block" role="img" aria-label="Capa do Estúdio Entre: o letreiro da casa sobre a agenda, e um evento novo arrastado para o sábado">
  <defs><pattern id="ce-dots" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="2" fill="#F6F5F0" opacity="0.16"></circle></pattern></defs>
  <rect width="1600" height="1000" fill="url(#ce-dots)"></rect>
  <text x="80" y="80" class="ce-m" style="font-size: 22px; fill: #D4D5FA">// agenda.tsx</text>
  <text x="1520" y="930" class="ce-m" style="font-size: 22px; fill: #D4D5FA; text-anchor: end">sanity → astro</text>

  <rect x="200" y="128" width="1200" height="744" rx="32" fill="#EC6838"></rect>
  ${lockup}
  <rect x="1100" y="180" width="160" height="54" rx="27" fill="#B9E4EB"></rect>
  <text x="1180" y="215" class="ce-g" style="font-size: 21px; font-weight: 700; fill: #3D1020; text-anchor: middle">+ Evento</text>
  <text x="1260" y="356" class="ce-d" style="font-size: 76px; fill: #B9E4EB; text-anchor: end">Agenda</text>
  <text x="1260" y="396" class="ce-g" style="font-size: 21px; font-weight: 500; fill: #F0EDE8; text-anchor: end">dezembro</text>

  <g class="ce-g" style="font-size: 18px; font-weight: 600; letter-spacing: 0.08em; fill: #B9E4EB; text-anchor: middle">${labels}</g>
  ${cols}
  ${events}
  <rect x="${SX}" y="${SY}" width="${SW}" height="${SH}" rx="14" fill="none" opacity="{{f.slot}}" style="stroke: #B9E4EB; stroke-width: 2.5; stroke-dasharray: 8 8"></rect>

  <g transform="{{f.card}}" opacity="{{f.cardOp}}">
    <rect x="${f1(SX + 10)}" y="${SY + 10}" width="${SW}" height="${SH}" rx="14" fill="rgba(61,16,32,.4)" opacity="{{f.lift}}"></rect>
    <rect x="${SX}" y="${SY}" width="${SW}" height="${SH}" rx="14" fill="#B9E4EB"></rect>
    <text x="${f1(SX + 12)}" y="${SY + 40}" class="ce-g" style="font-size: 23px; font-weight: 700; fill: #3D1020">Oficina</text>
    <text x="${f1(SX + 12)}" y="${SY + 68}" class="ce-g" style="font-size: 17px; font-weight: 500; fill: #3D1020; opacity: 0.75">sáb · 14h</text>
    ${cardKey(f1(SX + 12), SY + 122)}
  </g>
  <g opacity="{{f.sel}}">
    <rect x="${f1(SX - 8)}" y="${SY - 8}" width="${f1(SW + 16)}" height="${SH + 16}" fill="none" style="stroke: #2B2EFF; stroke-width: 2.5"></rect>
    <rect x="${f1(SX - 14)}" y="${SY - 14}" width="12" height="12" fill="#F6F5F0" style="stroke: #2B2EFF; stroke-width: 2.5"></rect>
    <rect x="${f1(SX + SW + 2)}" y="${SY - 14}" width="12" height="12" fill="#F6F5F0" style="stroke: #2B2EFF; stroke-width: 2.5"></rect>
    <rect x="${f1(SX - 14)}" y="${SY + SH + 2}" width="12" height="12" fill="#F6F5F0" style="stroke: #2B2EFF; stroke-width: 2.5"></rect>
    <rect x="${f1(SX + SW + 2)}" y="${SY + SH + 2}" width="12" height="12" fill="#F6F5F0" style="stroke: #2B2EFF; stroke-width: 2.5"></rect>
  </g>
  <path transform="{{f.cursor}}" d="M0 0 L0 40 L11 30 L18 46 L25 43 L18 28 L32 28 Z" fill="#0B0C1F" style="stroke: #F6F5F0; stroke-width: 3; stroke-linejoin: round"></path>

  <g transform="translate(1180 46) scale(0.7)">
    <circle cx="60" cy="60" r="44" fill="none" transform="{{f.arcRot}}" style="stroke: #D2FF4D; stroke-width: 13; stroke-linecap: round; stroke-dasharray: {{f.dash}}"></circle>
    <g opacity="{{f.eyes}}"><ellipse cx="46" cy="54" rx="6" ry="9" fill="#D2FF4D"></ellipse><ellipse cx="74" cy="54" rx="6" ry="9" fill="#D2FF4D"></ellipse></g>
    <path opacity="{{f.happy}}" d="M38 60 Q46 46 54 60 M66 60 Q74 46 82 60" fill="none" style="stroke: #D2FF4D; stroke-width: 7; stroke-linecap: round"></path>
  </g>

  <text x="800" y="930" class="ce-m" style="font-size: 22px; fill: #D4D5FA; text-anchor: middle">// estúdio entre · a equipe publica sozinha</text>
</svg>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"frame":{"editor":"enum","options":[1,2,3],"default":3},"w":{"editor":"int","default":800},"h":{"editor":"int","default":500},"$preview":{"width":800,"height":500}}'>
class Component extends DCLogic {
  renderVals() {
    const F = {
      1: { card: '', cardOp: 0, lift: 0, slot: 1, sel: 0, cursor: 'translate(1200 214)', arcRot: 'rotate(-62 60 60)', dash: '240 37', eyes: 1, happy: 0 },
      2: { card: 'translate(70 -190) rotate(-6 ${cx} ${cy})', cardOp: 1, lift: 1, slot: 1, sel: 0, cursor: 'translate(${f1(cx + 76)} ${cy - 178})', arcRot: 'rotate(-90 60 60)', dash: '60 217', eyes: 1, happy: 0 },
      3: { card: '', cardOp: 1, lift: 0, slot: 0, sel: 1, cursor: 'translate(${f1(cx + 24)} ${cy + 40})', arcRot: 'rotate(45 60 60)', dash: '70 207', eyes: 0, happy: 1 }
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
console.log(JSON.stringify({ bytes: html.length, lockupH: Math.round((t.word.y + t.word.h - minY) * s), slot: [SX, SY, SW, SH] }));
