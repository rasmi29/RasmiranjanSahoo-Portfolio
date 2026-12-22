/**
 * Builds the site's main link-preview image, used by every page that has no
 * picture of its own:
 *
 *   public/og.jpg   1200×630 JPEG
 *
 *   npm run og:site
 *
 * The homepage's first screen, as a card: the availability line, the name,
 * the role, the hero's three numbers (from the same sources the hero uses,
 * so they always match) and the Gravitones ID card hanging on its strap
 * under emerald light. Rendered in Chrome at 2× and scaled down.
 *
 * Needs Node 22.18+ (it imports lib/*.ts directly), Google Chrome
 * (playwright-core drives the installed one; set CHROME_PATH for another)
 * and a network connection for the fonts, Mona Sans and Geist Mono from
 * Google Fonts, as on the site. Run it when the numbers or the role change,
 * and commit the output.
 */
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { chromium } from "playwright-core";
import { inventoryTotals } from "../lib/workInventory.ts";
import { ledByMe, projects } from "../lib/projects.ts";

const root = join(import.meta.dirname, "..");
const target = join(root, "public", "og.jpg");
const dataUrl = (file, type) => `data:${type};base64,${readFileSync(join(root, "public", file)).toString("base64")}`;

// The hero's stats row (components/sections/HeroSection.tsx).
const stats = [
  [inventoryTotals.web, "Websites & portals"],
  [inventoryTotals.mobile, "Mobile apps"],
  [projects.filter((p) => p.engagement === "Gravitones" && ledByMe(p)).length, "Platforms led"],
];

const html = `<!doctype html>
<html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Mona+Sans:wght@300..900&family=Geist+Mono:wght@400..600&display=block" rel="stylesheet">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 1200px; height: 630px; overflow: hidden; background: #030504; }
  body { position: relative; font-family: "Mona Sans", sans-serif; color: #fff; }
  .rays { position: absolute; inset: -30% -20% 10% 20%;
    background: repeating-conic-gradient(from 150deg at 62% 0%, rgba(52,211,153,.13) 0deg 2.2deg, transparent 2.2deg 9deg);
    -webkit-mask-image: radial-gradient(60% 85% at 62% 0%, #000 0%, rgba(0,0,0,.5) 40%, transparent 78%);
    filter: blur(5px); }
  .glow { position: absolute; inset: 0;
    background: radial-gradient(34% 55% at 79% 52%, rgba(16,185,129,.22), transparent 72%),
                radial-gradient(45% 60% at 0% 100%, rgba(16,185,129,.07), transparent 70%); }
  .grain { position: absolute; inset: 0; background: url(${dataUrl("grain.webp", "image/webp")}); opacity: .09; mix-blend-mode: overlay; }
  .pill { position: absolute; left: 72px; top: 62px; display: flex; align-items: center; gap: 12px; padding: 11px 20px;
    border: 1px solid rgba(255,255,255,.12); border-radius: 999px; background: rgba(255,255,255,.04);
    font-family: "Geist Mono", monospace; font-size: 14.5px; letter-spacing: .2em; text-transform: uppercase; color: #d4d4d4; }
  .pill i { width: 9px; height: 9px; border-radius: 50%; background: #34d399; box-shadow: 0 0 0 5px rgba(52,211,153,.15), 0 0 16px #34d399; }
  h1 { position: absolute; left: 66px; top: 132px; font-size: 116px; line-height: .87; font-weight: 850; letter-spacing: -.055em; }
  h1 span { display: block; }
  h1 .lit { background: linear-gradient(180deg, #ffffff 8%, #a3a3a3 58%, #404040 100%); -webkit-background-clip: text; color: transparent; }
  .role { position: absolute; left: 72px; top: 355px; font-size: 30px; font-weight: 420; letter-spacing: -.01em; color: #d4d4d4; }
  .role small { display: block; margin-top: 10px; font-family: "Geist Mono", monospace; font-size: 14px; letter-spacing: .18em; text-transform: uppercase; color: #34d399; }
  .stats { position: absolute; left: 72px; top: 452px; display: flex; }
  .stats div { padding-right: 34px; margin-right: 34px; border-right: 1px solid rgba(255,255,255,.1); }
  .stats div:last-child { border: 0; }
  .stats b { display: block; font-size: 48px; line-height: 1; font-weight: 760; letter-spacing: -.035em; }
  .stats span { display: block; margin-top: 9px; font-family: "Geist Mono", monospace; font-size: 12.5px; letter-spacing: .16em; text-transform: uppercase; color: #8a8f98; }
  .foot { position: absolute; left: 72px; bottom: 44px; display: flex; gap: 22px; align-items: baseline; font-family: "Geist Mono", monospace; }
  .foot b { font-weight: 500; font-size: 18px; color: #34d399; letter-spacing: .04em; }
  .foot span { font-size: 14px; letter-spacing: .12em; color: #6b7280; }
  /* The ID card on its strap, swinging a little. */
  .hang { position: absolute; left: 802px; top: -16px; width: 290px; transform: rotate(-4.5deg); transform-origin: 50% 0; }
  .strap { position: relative; margin: 0 auto; width: 41px; height: 172px; background: #0b0d0c; box-shadow: 0 0 0 1px rgba(255,255,255,.06);
    display: flex; align-items: flex-end; justify-content: center; padding-bottom: 14px; overflow: hidden; }
  .strap em { font-style: normal; writing-mode: vertical-rl; font-size: 12px; font-weight: 900; letter-spacing: .14em; text-transform: uppercase; color: #fff; }
  .clip { position: absolute; left: 50%; top: 158px; width: 50px; height: 22px; transform: translateX(-50%); border-radius: 4px; background: #16191b; box-shadow: 0 0 0 1px rgba(255,255,255,.12); z-index: 2; }
  .card { position: relative; margin-top: -6px; width: 290px; aspect-ratio: 1024 / 1440; border-radius: 18px; overflow: hidden;
    background: url(${dataUrl("id-card/front.webp", "image/webp")}) center / cover;
    box-shadow: 0 46px 90px -24px rgba(0,0,0,.95), 0 0 0 1px rgba(255,255,255,.1), 0 0 80px -10px rgba(16,185,129,.35); }
  .card::before { content: ""; position: absolute; left: 50%; top: 4.2%; width: 21%; height: 3.1%; transform: translateX(-50%); border-radius: 99px; background: rgba(0,0,0,.85); }
  .card::after { content: ""; position: absolute; inset: 0; background: linear-gradient(115deg, rgba(255,255,255,.14) 0%, transparent 32%); }
</style></head>
<body>
  <div class="rays"></div>
  <div class="glow"></div>
  <div class="grain"></div>
  <p class="pill"><i></i>Open to full-time roles</p>
  <h1><span>Rasmiranjan</span><span class="lit">Sahoo</span></h1>
  <p class="role">Full-Stack &amp; React Native Developer<small>Software Development Engineer @ Gravitones</small></p>
  <div class="stats">${stats.map(([v, l]) => `<div><b>${v}</b><span>${l.replace("&", "&amp;")}</span></div>`).join("")}</div>
  <p class="foot"><b>rasmiranjan.in</b><span>Next.js · React Native · Node.js</span></p>
  <div class="hang"><div class="strap"><em>Gravitones</em></div><span class="clip"></span><div class="card"></div></div>
</body></html>`;

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const ok = await page.evaluate(() => document.fonts.check('850 116px "Mona Sans"') && document.fonts.check('500 18px "Geist Mono"'));
  if (!ok) throw new Error("Mona Sans or Geist Mono didn't load from Google Fonts; check the connection and run it again.");
  const png = await page.screenshot({ type: "png" });
  await sharp(png).resize(1200, 630).jpeg({ quality: 86, mozjpeg: true }).toFile(target);
  console.log(`og.jpg  ${Math.round(statSync(target).size / 1024)} KB  (${stats.map(([v, l]) => `${v} ${l}`).join(", ")})`);
} finally {
  await browser.close();
}
