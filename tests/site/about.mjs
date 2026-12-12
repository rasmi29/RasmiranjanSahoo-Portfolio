// Phase 4 checks: Profile Card portrait, sticky About column, GSAP timeline,
// Logo Loop bands, Skills grid light.  usage: node tests/site/about.mjs [siteDir=out] [shotsDir]
import fs from "node:fs";
import path from "node:path";
import { harness, settle } from "./harness.mjs";

const { PORT, browser, check, errors, shot, siteDir, finish } = await harness();
async function open(url, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  await ctx.addInitScript(() => sessionStorage.setItem("intro-seen", "1"));
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${url}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${url}: ${m.text()}`));
  await page.goto(`http://localhost:${PORT}${url}`, { waitUntil: "networkidle" });
  await settle(page);
  await page.waitForTimeout(1500);
  return { ctx, page };
}
async function wheelTo(page, target) {
  await page.mouse.move(80, 450);
  for (let round = 0; round < 4; round++) {
    for (let i = 0; i < 60; i++) {
      const d = Math.round(target - (await page.evaluate(() => scrollY)));
      if (Math.abs(d) < 6) break;
      await page.mouse.wheel(0, Math.max(-800, Math.min(800, d)));
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(1200);
    if (Math.abs(target - (await page.evaluate(() => scrollY))) < 6) break;
  }
}
const absTop = (page, sel) => page.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().top + scrollY), sel);
const timeline = (page) =>
  page.evaluate(() => {
    const line = document.querySelector("[data-timeline-line]");
    const dots = [...document.querySelectorAll("[data-timeline-dot]")];
    return {
      scale: +new DOMMatrix(getComputedStyle(line).transform).d.toFixed(2),
      lit: dots.filter((d) => +getComputedStyle(d.firstElementChild).opacity < 0.5).length,
      dots: dots.length,
    };
  });

// ---------------- Server HTML ----------------
{
  const html = fs.readFileSync(path.join(siteDir, "index.html"), "utf8");
  const about = html.slice(html.indexOf('id="about"'), html.indexOf('id="skills"'));
  check("HTML: portrait keeps figure, alt text and figcaption", /<figure[\s\S]*?<img alt="Rasmiranjan Sahoo, full-stack[\s\S]*?<figcaption/.test(about));
  check("HTML: the card adds no heading", (about.match(/<h[1-6][\s>]/g) || []).length === (about.match(/<h[1-6][\s>]/g) || []).length && !/<h3[^>]*>Rasmiranjan Sahoo/.test(about));
  check("HTML: timeline line and dots are drawn and lit without JS", /data-timeline-line/.test(about) && (about.match(/data-timeline-dot="" class="[^"]*bg-emerald-500[^"]*"><span data-dot-off="" class="[^"]*opacity-0/g) || []).length === 4);
}

// ---------------- Desktop ----------------
{
  const { ctx, page } = await open("/");
  const aboutTop = await absTop(page, "#about");

  // Profile card: the intro tilt plays when it first comes into view, not at load.
  const atLoad = await page.evaluate(() => getComputedStyle(document.querySelector("#about figure > div")).getPropertyValue("--pc-active").trim());
  await page.evaluate(() => {
    const el = document.querySelector("#about figure > div");
    window.__pcMax = 0;
    const f = () => {
      window.__pcMax = Math.max(window.__pcMax, +getComputedStyle(el).getPropertyValue("--pc-active"));
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await wheelTo(page, aboutTop + 300);
  const intro = await page.evaluate(() => window.__pcMax);
  check("Profile card plays its intro tilt on first view, not at load", +atLoad === 0 && intro > 0.5, `at load ${atLoad}, peak ${intro.toFixed(2)}`);
  await page.waitForTimeout(2500);

  // Sticky portrait column.
  const col = "#about figure";
  await wheelTo(page, aboutTop + 450);
  const t1 = await page.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().top), col);
  await wheelTo(page, aboutTop + 900);
  const t2 = await page.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().top), col);
  check("Portrait column sticks while the bio scrolls", t1 === t2 && t2 === 96, `${t1} → ${t2}`);

  // Hover: tilt, holo and colour.
  const card = await page.locator("#about figure > div").boundingBox();
  await page.mouse.move(card.x + card.width * 0.8, card.y + card.height * 0.25, { steps: 8 });
  await page.waitForTimeout(700);
  const hover = await page.evaluate(() => {
    const el = document.querySelector("#about figure > div");
    const cs = getComputedStyle(el);
    return {
      active: +cs.getPropertyValue("--pc-active"),
      ry: cs.getPropertyValue("--pc-rotate-y").trim(),
      gray: getComputedStyle(el.querySelector("img")).filter,
    };
  });
  check("Hovering the portrait tilts it and lights the foil", hover.active > 0.8 && hover.ry !== "0.000deg", JSON.stringify(hover));
  await page.waitForTimeout(800);
  await shot(page, "d-profile-hover", { clip: { x: 0, y: 60, width: 760, height: 840 } });
  await page.mouse.move(1300, 450, { steps: 4 });

  // Timeline draws with scroll.
  const railTop = await absTop(page, "[data-timeline-line]");
  await wheelTo(page, railTop - 900);
  const before = await timeline(page);
  check("Timeline waits undrawn, dots grey", before.scale < 0.05 && before.lit === 0, JSON.stringify(before));
  const railH = await page.evaluate(() => document.querySelector("[data-timeline-line]").offsetHeight);
  await wheelTo(page, railTop - 675 + railH * 0.45);
  const mid = await timeline(page);
  check("Mid-way: line part drawn, some dots lit", mid.scale > 0.15 && mid.scale < 0.9 && mid.lit > 0 && mid.lit < mid.dots, JSON.stringify(mid));
  await shot(page, "d-timeline-mid");
  await wheelTo(page, railTop + railH);
  const after = await timeline(page);
  check("Read through: line fully drawn, every dot lit", after.scale > 0.98 && after.lit === after.dots, JSON.stringify(after));
  await wheelTo(page, railTop - 900);
  const back = await timeline(page);
  check("Scrolling back undraws it", back.scale < 0.05 && back.lit === 0, JSON.stringify(back));

  // Logo Loop bands.
  await page.evaluate(() => document.querySelector("#skills [role=region]").scrollIntoView({ block: "center" }));
  await page.mouse.move(80, 120);
  await page.waitForTimeout(1500);
  const x = () => page.evaluate(() => [...document.querySelectorAll("#skills [role=region]")].map((r) => Math.round(new DOMMatrix(getComputedStyle(r.querySelector("ul").parentElement).transform).e)));
  const a = await x();
  await page.waitForTimeout(1000);
  const b = await x();
  const v = b.map((n, i) => n - a[i]);
  check("Two Logo Loop bands, drifting opposite ways", a.length === 2 && v[0] < -15 && v[1] > 15, `moved ${v.join(", ")} px/s`);
  const band = await page.locator("#skills [role=region]").first().boundingBox();
  await page.mouse.move(band.x + band.width / 2, band.y + band.height / 2, { steps: 4 });
  await page.waitForTimeout(1200);
  const c = await x();
  await page.waitForTimeout(1000);
  const d = await x();
  check("Hovering a band slows it to a crawl", Math.abs(d[0] - c[0]) < Math.abs(v[0]) * 0.5, `${d[0] - c[0]} vs ${v[0]} px/s`);
  await shot(page, "d-logoloop-hover", { clip: { x: 0, y: band.y - 40, width: 1440, height: band.height * 2 + 120 } });

  // Skills grid light + neighbouring borders.
  const grid = await page.evaluate(() => {
    const g = document.querySelector("#skills article").parentElement;
    g.scrollIntoView({ block: "center" });
    return true;
  });
  await page.waitForTimeout(900);
  const arts = await page.locator("#skills article").all();
  const b0 = await arts[0].boundingBox();
  const b1 = await arts[1].boundingBox();
  // In the gap between the first two cards.
  await page.mouse.move(b0.x + b0.width + (b1.x - b0.x - b0.width) / 2, b0.y + b0.height / 2, { steps: 6 });
  await page.waitForTimeout(800);
  const glow = await page.evaluate(() => {
    const light = document.querySelector("#skills article").parentElement.previousElementSibling;
    const edges = [...document.querySelectorAll("#skills article")].slice(0, 2).map((a) => {
      const spans = [...a.firstElementChild.children].filter((c) => c.tagName === "SPAN");
      return +(+getComputedStyle(spans[spans.length - 1]).opacity).toFixed(2);
    });
    return { light: getComputedStyle(light).opacity, edges };
  });
  check("Grid light follows the cursor, both neighbouring borders glow", glow.light === "1" && glow.edges.every((e) => e > 0.1), JSON.stringify(glow));
  await shot(page, "d-skills-grid-light");
  await ctx.close();
}

// ---------------- Laptop heights: the stuck column fits ----------------
for (const [width, height] of [[1280, 720], [1366, 768], [1440, 900]]) {
  const { ctx, page } = await open("/", { viewport: { width, height } });
  const aboutTop = await absTop(page, "#about");
  await wheelTo(page, aboutTop + 700);
  await page.waitForTimeout(2600);
  const m = await page.evaluate(() => {
    const col = document.querySelector("#about figure").parentElement;
    const stats = [...col.querySelectorAll("dl span.tabular-nums")].map((e) => e.textContent);
    return { top: Math.round(col.getBoundingClientRect().top), bottom: Math.round(col.getBoundingClientRect().bottom), stats };
  });
  check(`${width}x${height}: stuck column, resume button included, fits on screen; counters finished`, m.top === 96 && m.bottom <= height - 8 && m.stats.every((v) => /^[1-9]\d*\+?$/.test(v)), JSON.stringify(m));
  if (width === 1366) await shot(page, "d-about-1366x768");
  await ctx.close();
}

// ---------------- Reduced motion ----------------
{
  const { ctx, page } = await open("/", { reducedMotion: "reduce" });
  const railTop = await absTop(page, "[data-timeline-line]");
  await page.evaluate((y) => scrollTo(0, y), railTop - 900);
  await page.waitForTimeout(600);
  const t = await timeline(page);
  check("Reduced motion: timeline drawn and lit from the start", t.scale === 1 && t.lit === t.dots, JSON.stringify(t));
  await page.evaluate(() => document.querySelector("#skills [role=region]").scrollIntoView({ block: "center" }));
  await page.waitForTimeout(800);
  const pos = () => page.evaluate(() => Math.round(new DOMMatrix(getComputedStyle(document.querySelector("#skills [role=region] ul").parentElement).transform).e));
  const p1 = await pos();
  await page.waitForTimeout(1000);
  check("Reduced motion: logo bands hold still", Math.abs((await pos()) - p1) < 2);
  await ctx.close();
}

// ---------------- Phone ----------------
{
  const { ctx, page } = await open("/", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await page.evaluate(() => document.querySelector("#about figure").scrollIntoView({ block: "center" }));
  await page.waitForTimeout(1500);
  const fig = await page.evaluate(() => {
    const card = document.querySelector("#about figure > div").getBoundingClientRect();
    const cap = document.querySelector("#about figcaption").getBoundingClientRect();
    const info = getComputedStyle(document.querySelector("#about figure [aria-hidden=true].absolute")).display;
    return { cardW: Math.round(card.width), sideBySide: cap.left > card.right - 2, info };
  });
  check("Phone: small portrait card beside its caption, name overlay hidden", fig.cardW <= 150 && fig.sideBySide && fig.info === "none", JSON.stringify(fig));
  await shot(page, "m-about");
  for (let y = 0; y < 14000; y += 700) await page.evaluate((y) => scrollTo(0, y), y);
  await page.waitForTimeout(800);
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  check("Phone: no sideways overflow", w <= 390, `${w}`);
  await page.evaluate(() => document.querySelector("#skills [role=region]").scrollIntoView({ block: "center" }));
  await page.waitForTimeout(800);
  await shot(page, "m-skills-bands");
  await ctx.close();
}

check("No console errors or page errors", errors.length === 0, errors.slice(0, 5).join(" || "));
await finish();
