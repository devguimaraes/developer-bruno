// Vetoriza a marca clara sobre fundo laranja (marching squares + Douglas-Peucker).
// uso: node docs/handoff/capas/trace.mjs <imagem> <saida.json> <corteY>
// Para o Entre: estudio-entre-logo.webp, corteY 715 (gera estudio-entre-trace.json).
// corteY separa contornos de cima (chave) dos de baixo (letreiro), em px da imagem.
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const [, , imgPath, outPath, cutArg] = process.argv;
const CUT = Number(cutArg);

const { data, info } = await sharp(imgPath).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;
const ch = info.channels;
// azul da marca: laranja tem B baixo (~56), ciano tem B alto (~235)
const val = new Float32Array((W + 2) * (H + 2));
const GW = W + 2;
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const b = data[(y * W + x) * ch + 2];
    val[(y + 1) * GW + (x + 1)] = Math.min(1, Math.max(0, (b - 56) / (235 - 56)));
  }
}
const GH = H + 2;
const v = (x, y) => val[y * GW + x];
const T = 0.5;
const lerp = (a, b) => (T - a) / (b - a);
const pt = new Map();
const edgePoint = (id) => {
  if (pt.has(id)) return id;
  const [k, xs, ys] = id.split(":");
  const x = Number(xs);
  const y = Number(ys);
  if (k === "h") pt.set(id, [x + lerp(v(x, y), v(x + 1, y)), y]);
  else pt.set(id, [x, y + lerp(v(x, y), v(x, y + 1))]);
  return id;
};
const adj = new Map();
const link = (a, b) => {
  edgePoint(a);
  edgePoint(b);
  if (!adj.has(a)) adj.set(a, []);
  if (!adj.has(b)) adj.set(b, []);
  adj.get(a).push(b);
  adj.get(b).push(a);
};
for (let y = 0; y < GH - 1; y++) {
  for (let x = 0; x < GW - 1; x++) {
    const tl = v(x, y);
    const tr = v(x + 1, y);
    const br = v(x + 1, y + 1);
    const bl = v(x, y + 1);
    const c = (tl > T ? 8 : 0) | (tr > T ? 4 : 0) | (br > T ? 2 : 0) | (bl > T ? 1 : 0);
    if (c === 0 || c === 15) continue;
    const top = `h:${x}:${y}`;
    const bot = `h:${x}:${y + 1}`;
    const lef = `v:${x}:${y}`;
    const rig = `v:${x + 1}:${y}`;
    const mid = (tl + tr + br + bl) / 4 > T;
    switch (c) {
      case 1: case 14: link(lef, bot); break;
      case 2: case 13: link(bot, rig); break;
      case 3: case 12: link(lef, rig); break;
      case 4: case 11: link(top, rig); break;
      case 6: case 9: link(top, bot); break;
      case 7: case 8: link(lef, top); break;
      case 5: if (mid) { link(lef, top); link(bot, rig); } else { link(lef, bot); link(top, rig); } break;
      case 10: if (mid) { link(top, rig); link(lef, bot); } else { link(lef, top); link(bot, rig); } break;
    }
  }
}
const seen = new Set();
const rings = [];
for (const start of adj.keys()) {
  if (seen.has(start)) continue;
  const ring = [];
  let prev = null;
  let cur = start;
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    ring.push(pt.get(cur));
    const next = adj.get(cur).find((n) => n !== prev && !seen.has(n));
    prev = cur;
    cur = next;
  }
  if (ring.length > 8) rings.push(ring);
}
const dp = (pts, tol) => {
  if (pts.length < 3) return pts;
  const [ax, ay] = pts[0];
  const [bx, by] = pts[pts.length - 1];
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  let best = -1;
  let bi = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * (pts[i][0] - ax) - dx * (pts[i][1] - ay)) / len;
    if (d > best) { best = d; bi = i; }
  }
  if (best <= tol) return [pts[0], pts[pts.length - 1]];
  return [...dp(pts.slice(0, bi + 1), tol).slice(0, -1), ...dp(pts.slice(bi), tol)];
};
const groups = { key: [], word: [] };
for (const r of rings) {
  const maxY = Math.max(...r.map((p) => p[1]));
  // divide o anel no ponto mais distante do início para o DP funcionar em anel fechado
  let far = 0;
  let fd = -1;
  for (let i = 0; i < r.length; i++) {
    const d = Math.hypot(r[i][0] - r[0][0], r[i][1] - r[0][1]);
    if (d > fd) { fd = d; far = i; }
  }
  const s = [...dp(r.slice(0, far + 1), 0.45).slice(0, -1), ...dp([...r.slice(far), r[0]], 0.45).slice(0, -1)];
  (maxY < CUT ? groups.key : groups.word).push(s);
}
const out = {};
for (const [name, rs] of Object.entries(groups)) {
  const all = rs.flat();
  const minX = Math.min(...all.map((p) => p[0]));
  const minY = Math.min(...all.map((p) => p[1]));
  const maxX = Math.max(...all.map((p) => p[0]));
  const maxY = Math.max(...all.map((p) => p[1]));
  const f = (n) => String(Math.round(n * 2) / 2);
  const d = rs.map((r) => "M" + r.map(([x, y]) => `${f(x - minX)} ${f(y - minY)}`).join("L") + "Z").join("");
  out[name] = { d, w: maxX - minX, h: maxY - minY, x: minX, y: minY, rings: rs.length, points: all.length, bytes: d.length };
}
writeFileSync(outPath, JSON.stringify(out));
for (const [k, o] of Object.entries(out)) console.log(k, { w: o.w, h: o.h, x: o.x, y: o.y, rings: o.rings, points: o.points, bytes: o.bytes });
