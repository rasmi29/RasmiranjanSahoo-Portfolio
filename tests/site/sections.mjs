// Phase 5 checks: certificate Glare Hover, Contact Dot Grid, phone Staggered
// Menu, footer Scroll Velocity band and Text Pressure signature.
// usage: node tests/site/sections.mjs [siteDir=out] [shotsDir]
import fs from "node:fs";
import path from "node:path";
import { harness, settle } from "./harness.mjs";
import sharp from "sharp";

const { PORT, browser, check, errors, shot, siteDir, finish } = await harness();
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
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
const greenPixels = async (page, clip) => {
  const { data, info } = await sharp(await page.screenshot({ clip })).raw().toBuffer({ resolveWithObject: true });
  let n = 0;
  for (let i = 0; i < data.length; i += info.channels) if (data[i + 1] > data[i] + 50 && data[i + 1] > data[i + 2] + 15) n++;
  return n;
};
/** Row x offsets of the footer band, in px. */
const bandX = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("footer .whitespace-nowrap.flex")].slice(0, 2).map((el) => new DOMMatrix(getComputedStyle(el).transform).m41),
  );
const letters = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("footer [aria-hidden] .inline-block")].map((s) => {
      const m = /["']wght["'] (\d+), ["']wdth["'] (\d+)/.exec(s.style.fontVariationSettings) || [];
      return { wght: +m[1], wdth: +m[2], color: s.style.color };
    }),
  );

// ---------------- Server HTML ----------------
{
  const html = fs.readFileSync(path.join(siteDir, "index.html"), "utf8");
  const certs = html.slice(html.indexOf('id="certificates-heading"'), html.indexOf('id="contact"'));
  check("HTML: three certificate links, new tab, alt text kept", (certs.match(/target="_blank" rel="noopener noreferrer"/g) || []).length === 3 && (certs.match(/certificate"/g) || []).length >= 3);
  check("HTML: glare layers are aria-hidden", (certs.match(/<span class="pointer-events-none absolute inset-0 z-\[2\][^"]*" aria-hidden="true"/g) || []).length === 3 || (certs.match(/aria-hidden="true"><span class="absolute left-1\/2/g) || []).length === 3);
  const contact = html.slice(html.indexOf('id="contact"'), html.indexOf("<footer"));
  check("HTML: Contact dots are decorative and the WebGL canvas is not prerendered", /aria-hidden="true" data-contact-dots=""/.test(contact) && !/<canvas/.test(contact));
  const footer = html.slice(html.indexOf("<footer"));
  check("HTML: footer has no h1; signature is aria-hidden, 16 letters", !/<h1/.test(footer) && (footer.match(/class="inline-block transition-none" style="font-variation-settings:/g) || []).length === 16);
  check("HTML: services band readable once, copies aria-hidden", /Websites/.test(footer) && (footer.match(/<span class="flex-shrink-0 " aria-hidden="true">/g) || []).length === 6);
  check("HTML: phone menu not rendered while closed", !/id="mobile-menu"/.test(html));
  const preloads = [...html.matchAll(/<link rel="preload" href="([^"]+\.woff2)"/g)].map((m) => m[1]);
  check("HTML: signature font is not preloaded", preloads.length === 2, preloads.join(", "));
}

// ---------------- Desktop ----------------
{
  const { ctx, page } = await open("/");
  const before = await page.evaluate(() => document.querySelectorAll("[data-contact-dots] canvas").length);

  // Certificates: intro sweep, then a sweep on hover. Positions are the
  // band's offset along the sweep, in px.
  const certTop = await absTop(page, "#certificates-heading");
  await page.evaluate(() => {
    window.__bands = new Set();
    const band = () => document.querySelector("#certificates-heading")?.closest("section").querySelector("li [aria-hidden] > span");
    const f = () => {
      const b = band();
      const m = b && /translateX\((-?[\d.]+)px\)/.exec(b.style.transform);
      if (m) window.__bands.add(+m[1]);
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await wheelTo(page, certTop - 200);
  await page.waitForTimeout(1600);
  const intro = await page.evaluate(() => ({ min: Math.min(...window.__bands), max: Math.max(...window.__bands), n: window.__bands.size }));
  check("Certificates: a glare streak sweeps each card once as the row scrolls in", intro.n > 3 && intro.min < -100 && intro.max > 100, JSON.stringify(intro));
  const card = await page.evaluate(() => {
    const r = document.querySelector("#certificates-heading").closest("section").querySelector("li").getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  await page.evaluate(() => window.__bands.clear());
  await page.mouse.move(card.x - 30, card.y + card.h / 2);
  await page.mouse.move(card.x + 40, card.y + card.h / 2, { steps: 4 });
  await page.waitForTimeout(250);
  await shot(page, "d-cert-glare", { clip: { x: 0, y: Math.max(0, card.y - 60), width: 1440, height: card.h + 120 } });
  await page.waitForTimeout(500);
  const hover = await page.evaluate(() => ({ min: Math.min(...window.__bands), max: Math.max(...window.__bands), n: window.__bands.size }));
  check("Certificates: hovering a card sweeps the glare across it", hover.n > 3 && hover.max - hover.min > 200, JSON.stringify(hover));

  // Contact: the dot grid mounts only as the section nears.
  const contactTop = await absTop(page, "#contact");
  await wheelTo(page, contactTop);
  await page.waitForTimeout(1500);
  const grid = await page.evaluate(() => {
    const c = document.querySelector("[data-contact-dots] canvas");
    return c ? { w: c.width, h: c.height, css: getComputedStyle(c.previousElementSibling ?? c).display } : null;
  });
  check("Contact: Dot Grid is not loaded at first, then mounts as the section nears", before === 0 && grid && grid.w > 0 && grid.h > 0, `before ${before}, after ${JSON.stringify(grid)}`);
  const head = await page.evaluate(() => {
    const r = document.querySelector("#contact-heading").getBoundingClientRect();
    return { x: r.x + r.width + 120, y: r.y + r.height / 2 };
  });
  const far = { x: 1300, y: head.y, width: 120, height: 120 };
  for (let i = 0; i < 12; i++) await page.mouse.move(head.x + i * 4, head.y + i * 2);
  await page.waitForTimeout(120);
  const nearGreen = await greenPixels(page, { x: head.x - 40, y: head.y - 40, width: 160, height: 140 });
  const farGreen = await greenPixels(page, { x: far.x, y: far.y - 60, width: far.width, height: far.height });
  check("Contact: dots near the cursor turn green, far ones stay grey", nearGreen > 30 && farGreen < nearGreen / 4, `near ${nearGreen}, far ${farGreen}`);
  await shot(page, "d-contact-dots");
  const formClip = await page.evaluate(() => {
    const r = document.querySelector("#contact form").getBoundingClientRect();
    return { x: r.x, y: r.y + r.height * 0.55, width: r.width, height: Math.min(200, r.height * 0.4) };
  });
  for (let i = 0; i < 10; i++) await page.mouse.move(formClip.x + 100 + i * 5, formClip.y + 60);
  await page.waitForTimeout(120);
  const formGreen = await greenPixels(page, formClip);
  check("Contact: no dots light up behind the lower half of the form", formGreen < 15, `${formGreen} green px`);

  // Footer band: two rows drifting opposite ways, faster while scrolling.
  const footTop = await absTop(page, "footer");
  await wheelTo(page, footTop - 300);
  await page.mouse.move(80, 200);
  const a0 = await bandX(page);
  await page.waitForTimeout(1000);
  const a1 = await bandX(page);
  const idle = a1.map((v, i) => v - a0[i]);
  check("Footer band: two rows drifting opposite ways", idle.length === 2 && Math.sign(idle[0]) === -Math.sign(idle[1]) && Math.abs(idle[0]) > 15, idle.map(Math.round).join(", "));
  const b0 = await bandX(page);
  const skews = [];
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, 140);
    await page.waitForTimeout(80);
    skews.push(await page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector("footer .whitespace-nowrap.flex")).transform).c));
  }
  const b1 = await bandX(page);
  const busy = Math.abs(b1[0] - b0[0]) / 0.48;
  check("Footer band: scrolling speeds it up and leans it", busy > Math.abs(idle[0]) * 1.5 && skews.some((c) => Math.abs(c) > 0.02), `${Math.round(Math.abs(idle[0]))} → ${Math.round(busy)} px/s, max skew ${Math.max(...skews.map(Math.abs)).toFixed(3)}`);

  // Text Pressure signature.
  await wheelTo(page, await page.evaluate(() => document.documentElement.scrollHeight - innerHeight));
  await page.mouse.move(80, 120);
  await page.waitForTimeout(800);
  const fit = await page.evaluate(() => {
    const box = document.querySelector("footer [aria-hidden].select-none");
    const spans = [...box.querySelectorAll(".inline-block")];
    const rowW = () => [...box.firstElementChild.children].map((r) => Math.round([...r.children].reduce((s, e) => s + e.getBoundingClientRect().width, 0)));
    const fam = box.firstElementChild.style.fontFamily;
    const saved = spans.map((s) => s.style.fontVariationSettings);
    spans.forEach((s) => (s.style.fontVariationSettings = "'wght' 900, 'wdth' 100"));
    const full = rowW();
    spans.forEach((s, i) => (s.style.fontVariationSettings = saved[i]));
    const rows = [...box.firstElementChild.children].map((r) => Math.round(r.getBoundingClientRect().width));
    return { cw: box.clientWidth, rows, full, size: box.firstElementChild.style.fontSize, loaded: [...document.fonts].some((f) => fam.includes(f.family.replace(/"/g, "")) && f.status === "loaded") };
  });
  check("Signature: own font loaded; even with every letter at full pressure the name fits", fit.loaded && fit.full[0] <= fit.cw && fit.full[0] <= fit.rows[0] + 1 && fit.rows[0] > fit.cw * 0.9, JSON.stringify(fit));
  const w0 = await letters(page);
  await page.waitForTimeout(700);
  const w1 = await letters(page);
  check("Signature: with no cursor on it, a wave of weight runs along the name", w0.some((l, i) => l.wght !== w1[i].wght), w1.map((l) => l.wght).join(" "));
  const first = await page.evaluate(() => {
    const r = document.querySelector("footer [aria-hidden].select-none .inline-block").getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  await page.mouse.move(first.x, first.y, { steps: 6 });
  await page.waitForTimeout(1200);
  const pressed = await letters(page);
  await shot(page, "d-footer-pressure");
  check("Signature: letters under the cursor swell heavy, wide and green; far ones stay light", pressed[0].wght > 750 && pressed[0].wdth > 90 && /color-mix/.test(pressed[0].color) && pressed[10].wght < 450, `first ${JSON.stringify(pressed[0])}, last of line 1 ${pressed[10].wght}`);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check("Desktop: no sideways overflow with letters swollen", overflow <= 0, `${overflow}`);
  await ctx.close();
}

// ---------------- Phone ----------------
{
  const { ctx, page } = await open("/", PHONE);
  const opener = 'button[aria-label="Open menu"]';
  await page.waitForTimeout(1500); // GSAP preloads at idle
  await page.tap(opener);
  await page.waitForTimeout(160);
  const mid = await page.evaluate(() => {
    const m = document.getElementById("mobile-menu");
    const x = (el) => new DOMMatrix(getComputedStyle(el).transform).m41;
    return m && { sheet: Math.round(x(m.querySelector("[data-menu-sheet]"))), layer: Math.round(x(m.querySelector("[data-menu-layer]"))) };
  });
  await shot(page, "m-menu-opening");
  await page.waitForTimeout(1500);
  const settled = await page.evaluate(() => {
    const m = document.getElementById("mobile-menu");
    const t = (el) => new DOMMatrix(getComputedStyle(el).transform);
    const labels = [...m.querySelectorAll("[data-menu-label]")].map((l) => Math.round(t(l).m42));
    return { sheet: Math.round(t(m.querySelector("[data-menu-sheet]")).m41), labels, focus: document.activeElement?.getAttribute("aria-label"), locked: getComputedStyle(document.body).position === "fixed" || getComputedStyle(document.documentElement).overflow === "hidden" || document.documentElement.classList.contains("lenis-stopped") };
  });
  await shot(page, "m-menu-open");
  check("Menu: layers and sheet sweep in from the right", mid && mid.sheet > 20 && mid.layer < mid.sheet, JSON.stringify(mid));
  check("Menu: settles with every link in place, focus on Close, page locked", settled.sheet === 0 && settled.labels.every((y) => y === 0) && settled.focus === "Close menu" && settled.locked, JSON.stringify(settled));
  await page.evaluate(() => {
    window.__slide = [];
    const f = () => {
      const m = document.getElementById("mobile-menu");
      if (!m) return;
      window.__slide.push(Math.round(new DOMMatrix(getComputedStyle(m.querySelector("[data-menu-sheet]")).transform).m41));
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(800);
  const slide = await page.evaluate(() => window.__slide);
  const closing = slide.filter((x) => x > 20 && x < 370).length;
  const closed = await page.evaluate(() => ({ gone: !document.getElementById("mobile-menu"), focus: document.activeElement?.getAttribute("aria-label") }));
  check("Menu: Escape slides it out, then removes it and returns focus to the opener", closing > 3 && closed.gone && closed.focus === "Open menu", `${closing} frames mid-slide (last x ${slide.at(-1)}), ${JSON.stringify(closed)}`);
  await page.tap(opener);
  await page.waitForTimeout(1300);
  await page.tap('#mobile-menu nav a:has-text("About")');
  await page.waitForTimeout(2200);
  const nav = await page.evaluate(() => ({ gone: !document.getElementById("mobile-menu"), about: Math.round(document.getElementById("about").getBoundingClientRect().top) }));
  check("Menu: a link closes the menu and scrolls to its section", nav.gone && Math.abs(nav.about) < 120, JSON.stringify(nav));

  const contactTop = await absTop(page, "#contact");
  await page.evaluate((y) => window.scrollTo(0, y), contactTop);
  await page.waitForTimeout(1200);
  const dots = await page.evaluate(() => ({ canvas: document.querySelectorAll("[data-contact-dots] canvas").length, css: getComputedStyle(document.querySelector("[data-contact-dots] > div")).display }));
  check("Phone: Contact shows still CSS dots, no WebGL", dots.canvas === 0 && dots.css !== "none", JSON.stringify(dots));
  await shot(page, "m-contact");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(1200);
  const pw0 = await letters(page);
  await page.waitForTimeout(600);
  const pw1 = await letters(page);
  const pfit = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, size: document.querySelector("footer [aria-hidden].select-none").firstElementChild.style.fontSize }));
  await shot(page, "m-footer");
  check("Phone: signature fits, and its wave runs without a cursor", pfit.over <= 0 && pfit.size && pw0.some((l, i) => l.wght !== pw1[i].wght), JSON.stringify(pfit));
  await ctx.close();
}

// ---------------- Reduced motion ----------------
{
  const { ctx, page } = await open("/", { reducedMotion: "reduce" });
  await wheelTo(page, (await absTop(page, "footer")) - 300);
  const r0 = await bandX(page);
  await page.waitForTimeout(800);
  const r1 = await bandX(page);
  check("Reduced motion: footer band holds still", r0.every((v, i) => v === r1[i]), `${r0} / ${r1}`);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(600);
  const still = await letters(page);
  check("Reduced motion: signature drawn once at a steady weight", still.every((l) => l.wght === 585 && l.wdth === 89), `${still[0].wght}/${still[0].wdth}`);
  const rfit = await page.evaluate(() => {
    const box = document.querySelector("footer [aria-hidden].select-none");
    const row = box.firstElementChild.firstElementChild;
    return { cw: box.clientWidth, row: Math.round(row.getBoundingClientRect().width), sw: row.scrollWidth, size: box.firstElementChild.style.fontSize };
  });
  check("Reduced motion: signature sized the same as with motion, and fits", rfit.size === "153px" && rfit.sw <= rfit.cw, JSON.stringify(rfit));
  await ctx.close();

  const m = await open("/", { ...PHONE, reducedMotion: "reduce" });
  await m.page.tap('button[aria-label="Open menu"]');
  await m.page.waitForTimeout(60);
  const inst = await m.page.evaluate(() => {
    const el = document.getElementById("mobile-menu");
    return el && getComputedStyle(el.querySelector("[data-menu-sheet]")).transform;
  });
  await m.page.keyboard.press("Escape");
  await m.page.waitForTimeout(60);
  const gone = await m.page.evaluate(() => !document.getElementById("mobile-menu"));
  check("Reduced motion: phone menu appears and disappears at once", inst === "none" && gone, `${inst}, gone ${gone}`);
  await m.ctx.close();
}

check("No console errors or page errors", errors.length === 0, errors.slice(0, 4).join(" | "));
await finish();
