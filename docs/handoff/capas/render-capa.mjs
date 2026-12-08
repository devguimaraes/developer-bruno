// Renderiza um componente de capa do canvas (.dc.html) em PNG, nos quadros e recortes das pranchas:
// quadro 3 em 800x500, quadros 1 e 2 em 432x270, e o quadro 3 nas Janelas 1,7 (374x220) e 1,0 (220x220).
// uso (na raiz do repo): node docs/handoff/capas/render-capa.mjs <capa.dc.html> <saida.png>
// As imagens que o canvas guarda como /_blob/<id> são trocadas pelas cópias em public/ (BLOBS).
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BLOBS = {
  "3e63ca423656c52d5097eec8dda94406": "public/agencia-multi-br.webp",
  d2539206a3098bc59da3f7eada2f3401: "public/banner-danila-rizo.webp",
};
const [file, out] = process.argv.slice(2);
const src = fs.readFileSync(file, "utf8");
const code = src.match(/class Component extends DCLogic \{([\s\S]*?)\n\}\n<\/script>/)[1];
const C = new Function("DCLogic", `return class Component extends DCLogic {${code}}`)(class {});
const helmet = src.match(/<helmet>([\s\S]*?)<\/helmet>/)[1];
let tpl = src.match(/<x-dc>([\s\S]*?)<\/x-dc>/)[1].replace(/<helmet>[\s\S]*?<\/helmet>/, "");
for (const [id, local] of Object.entries(BLOBS)) {
  tpl = tpl.replaceAll(`/_blob/${id}`, `file://${path.resolve(local)}`);
}
const get = (v, k) => k.trim().split(".").reduce((o, x) => o?.[x], v);
const one = (props) => {
  const c = new C();
  c.props = props;
  const v = c.renderVals();
  const body = tpl.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, k) => get(v, k) ?? "");
  return `<div style="display:inline-block;margin:8px;border-radius:22px;overflow:hidden;vertical-align:top">${body}</div>`;
};
const sizes = [[3, 800, 500], [1, 432, 270], [2, 432, 270], [3, 374, 220], [3, 220, 220]];
const cells = sizes.map(([frame, w, h]) => one({ frame, w, h })).join("");
const tmp = path.join(path.dirname(path.resolve(out)), ".render-capa.html");
fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8">${helmet}</head><body style="background:#ccc;width:2000px">${cells}</body></html>`);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2000, height: 600 } });
await page.goto(`file://${tmp}`);
await page.waitForTimeout(2500);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
fs.rmSync(tmp);
