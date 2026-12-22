/**
 * Builds the 2026 Recap's link-preview image:
 *
 *   public/og/recap.jpg   1200×630 JPEG
 *
 *   npm run og:recap
 *
 * Drawn from lib/recap2026.json in Chrome: the same seeded galaxy as the
 * page's hero (one dot per commit, one arm per product, January at the
 * centre), the title, four numbers and a strip of every day of the year.
 * Rendered at 2× and scaled down, so text and dots stay sharp.
 *
 * Needs Google Chrome (playwright-core drives the installed one, as the site
 * checks do; set CHROME_PATH to use another) and a network connection for
 * the fonts, Mona Sans and Geist Mono from Google Fonts, as on the site.
 * Run it after regenerating the recap data, and commit the output.
 */
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { chromium } from "playwright-core";

const root = join(import.meta.dirname, "..");
const recap = JSON.parse(readFileSync(join(root, "lib", "recap2026.json"), "utf8"));
const target = join(root, "public", "og", "recap.jpg");

const COLORS = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef"];
const HEAT = ["#141414", "#064e3b", "#047857", "#10b981", "#34d399", "#a7f3d0"];
const t = recap.totals;
const fmt = (n) => n.toLocaleString("en-US");
const dayTotals = recap.daily.map((r) => r.reduce((a, b) => a + b, 0));
const maxDay = Math.max(...dayTotals);
const level = (n) => (n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 10 ? 3 : n <= 20 ? 4 : 5);
const busiest = dayTotals.indexOf(maxDay);

const stats = [
  [fmt(t.commits), "commits"],
  [String(t.projects), "products"],
  [String(t.activeDays), "active days"],
  [`${Math.round(t.add / 1000)}K`, "lines written"],
];
const bars = dayTotals
  .map((n, d) => `<i style="height:${n ? Math.max(5, (n / maxDay) * 100) : 2}%;background:${HEAT[Math.max(1, level(n))]}${d === busiest ? ";box-shadow:0 0 10px #a7f3d0" : ""}"></i>`)
  .join("");

const html = `<!doctype html>
<html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Mona+Sans:wght@300..900&family=Geist+Mono:wght@400..600&display=block" rel="stylesheet">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 1200px; height: 630px; overflow: hidden; background: #030504; }
  body { position: relative; font-family: "Mona Sans", sans-serif; color: #fff; }
  canvas { position: absolute; inset: 0; width: 1200px; height: 630px; }
  .glow { position: absolute; inset: 0;
    background: radial-gradient(42% 62% at 79% 44%, rgba(16,185,129,.17), transparent 70%),
                radial-gradient(50% 70% at 0% 100%, rgba(16,185,129,.07), transparent 70%); }
  .fade { position: absolute; inset: 0;
    background: linear-gradient(90deg, #030504 0%, rgba(3,5,4,.94) 34%, rgba(3,5,4,.5) 50%, rgba(3,5,4,0) 62%); }
  .eyebrow { position: absolute; left: 72px; top: 62px; display: flex; align-items: center; gap: 14px;
    font-family: "Geist Mono", monospace; font-size: 18px; letter-spacing: .22em; text-transform: uppercase; color: #34d399; }
  .eyebrow i { width: 10px; height: 10px; border-radius: 50%; background: #34d399; box-shadow: 0 0 16px #34d399; }
  .eyebrow span { color: #737373; }
  h1 { position: absolute; left: 66px; top: 108px; font-size: 124px; line-height: .86; font-weight: 800; letter-spacing: -.055em; }
  h1 em { display: block; font-style: normal; color: #6b6b6b; }
  .stats { position: absolute; left: 72px; top: 358px; display: flex; gap: 38px; }
  .stats b { display: block; font-size: 42px; line-height: 1; font-weight: 750; letter-spacing: -.035em; }
  .stats span { display: block; margin-top: 9px; font-family: "Geist Mono", monospace; font-size: 12.5px; letter-spacing: .18em; text-transform: uppercase; color: #8a8f98; }
  .strip { position: absolute; left: 72px; right: 72px; bottom: 58px; height: 64px; display: flex; align-items: flex-end; gap: 1px; }
  .strip i { flex: 1; border-radius: 1px 1px 0 0; }
  .axis { position: absolute; left: 72px; right: 72px; bottom: 32px; display: flex; justify-content: space-between;
    font-family: "Geist Mono", monospace; font-size: 12px; letter-spacing: .16em; text-transform: uppercase; color: #5f6368; }
  .axis b { color: #d4d4d4; font-weight: 500; }
  .url { position: absolute; right: 72px; top: 64px; font-family: "Geist Mono", monospace; font-size: 16px; letter-spacing: .12em; color: #8a8f98; }
</style></head>
<body>
  <canvas id="c" width="2400" height="1260"></canvas>
  <div class="glow"></div>
  <div class="fade"></div>
  <p class="eyebrow"><i></i>2026 recap <span>· Rasmiranjan Sahoo</span></p>
  <h1>2026,<em>in commits.</em></h1>
  <div class="stats">${stats.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join("")}</div>
  <div class="strip">${bars}</div>
  <div class="axis"><span>Jan</span><span>Every day of the year · peak <b>${fmt(maxDay)} commits</b> in a day</span><span>Dec</span></div>
  <p class="url">rasmiranjan.in/recap</p>
<script>
  const daily = ${JSON.stringify(recap.daily)};
  const COLORS = ${JSON.stringify(COLORS)};
  const DAYS = ${recap.days};
  function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
  const cv = document.getElementById("c");
  const g = cv.getContext("2d");
  g.scale(2, 2);
  const CX = 900, CY = 262, R = 268, TILT = 0.47, SPIN = 1.25, ROLL = -0.12;
  const cs = Math.cos(SPIN), sn = Math.sin(SPIN), cr = Math.cos(ROLL), sr = Math.sin(ROLL);
  const project = (x, y, z) => {
    const xr = x * cs + z * sn, zr = -x * sn + z * cs;
    const px = xr * R, py = (zr * TILT - y) * R;
    return [CX + px * cr - py * sr, CY + px * sr + py * cr, zr];
  };
  const rand = rng(2026);
  // Faint stars behind everything.
  for (let k = 0; k < 520; k++) {
    g.fillStyle = "rgba(150,165,170," + (0.15 + rand() * 0.35) + ")";
    g.beginPath(); g.arc(rand() * 1200, rand() * 630, 0.4 + rand() * 0.8, 0, 6.283); g.fill();
  }
  // Month rings: the calendar, January in the middle, December at the rim.
  g.save(); g.translate(CX, CY); g.rotate(ROLL); g.strokeStyle = "rgba(52,211,153,.16)"; g.lineWidth = 1;
  for (let m = 0; m <= 12; m++) { const r = (0.16 + 0.84 * m / 12) * R; g.beginPath(); g.ellipse(0, 0, r, r * TILT, 0, 0, 6.283); g.stroke(); }
  g.restore();
  // One dot per commit, glowing where they bunch up.
  g.globalCompositeOperation = "lighter";
  const arms = COLORS.length;
  daily.forEach((row, d) => row.forEach((n, p) => {
    for (let k = 0; k < n; k++) {
      const r = 0.16 + 0.84 * ((d + rand()) / DAYS);
      const spread = 0.22 + r * 0.3;
      const a = (p / arms) * Math.PI * 2 + r * 4.2 + (rand() - 0.5) * spread;
      const rr = r + (rand() - 0.5) * 0.045;
      const [x, y, z] = project(Math.cos(a) * rr, (rand() - 0.5) * 0.06 * (1.2 - r), Math.sin(a) * rr);
      const size = (1.3 + rand() * 2.2 + (n > 8 ? 1 : 0)) * 0.62;
      const depth = 0.65 + 0.35 * (z + 1) / 2;
      const glow = g.createRadialGradient(x, y, 0, x, y, size * 3.2);
      glow.addColorStop(0, COLORS[p] + "55"); glow.addColorStop(1, COLORS[p] + "00");
      g.fillStyle = glow; g.beginPath(); g.arc(x, y, size * 3.2, 0, 6.283); g.fill();
      g.globalAlpha = depth; g.fillStyle = COLORS[p]; g.beginPath(); g.arc(x, y, size, 0, 6.283); g.fill(); g.globalAlpha = 1;
    }
  }));
  // A bright core.
  const core = g.createRadialGradient(CX, CY, 0, CX, CY, 70);
  core.addColorStop(0, "rgba(167,243,208,.35)"); core.addColorStop(1, "rgba(167,243,208,0)");
  g.fillStyle = core; g.beginPath(); g.arc(CX, CY, 70, 0, 6.283); g.fill();
  window.drawn = true;
</script>
</body></html>`;

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.drawn === true);
  await page.evaluate(() => document.fonts.ready);
  const ok = await page.evaluate(() => document.fonts.check('800 124px "Mona Sans"') && document.fonts.check('500 18px "Geist Mono"'));
  if (!ok) throw new Error("Mona Sans or Geist Mono didn't load from Google Fonts; check the connection and run it again.");
  const png = await page.screenshot({ type: "png" });
  await sharp(png).resize(1200, 630).jpeg({ quality: 86, mozjpeg: true }).toFile(target);
  console.log(`og/recap.jpg  ${Math.round(statSync(target).size / 1024)} KB`);
} finally {
  await browser.close();
}
