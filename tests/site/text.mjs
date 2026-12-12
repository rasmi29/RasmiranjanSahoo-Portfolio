// Behaviour checks for the Phase 2 text primitives, against the static export.
// usage: node tests/site/text.mjs [siteDir=out] [shotsDir]
import fs from "node:fs";
import path from "node:path";
import { harness, settle } from "./harness.mjs";

const { PORT, browser, check, errors, shot, siteDir, finish } = await harness();
const BASE = `http://localhost:${PORT}`;

async function open(url, opts = {}, { skipIntro = true, early = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  if (skipIntro) await ctx.addInitScript(() => sessionStorage.setItem("intro-seen", "1"));
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${url}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${url}: ${m.text()}`));
  if (early) {
    await page.goto(BASE + url, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.documentElement.dataset.intro);
    await page.waitForTimeout(300);
    return { ctx, page };
  }
  await page.goto(BASE + url, { waitUntil: "networkidle" });
  await settle(page);
  await page.waitForTimeout(1200);
  return { ctx, page };
}

/** Put an element's top at `frac` of the viewport height, the way a reader would get there: by wheel. */
async function bring(page, sel, frac = 0.6) {
  let prev = null;
  let still = 0;
  for (let i = 0; i < 30; i++) {
    // Let Lenis finish easing to the last wheel's target before measuring,
    // or the element keeps moving after we stop.
    await page.evaluate(
      () =>
        new Promise((done) => {
          let last = scrollY;
          let calm = 0;
          const t0 = performance.now();
          const f = () => {
            calm = Math.abs(scrollY - last) < 0.5 ? calm + 1 : 0;
            last = scrollY;
            if (calm >= 6 || performance.now() - t0 > 2500) done();
            else requestAnimationFrame(f);
          };
          requestAnimationFrame(f);
        }),
    );
    const [d, onScreen] = await page.evaluate(
      ([s, f]) => {
        const top = document.querySelector(s).getBoundingClientRect().top;
        return [Math.round(top - innerHeight * f), top > 0 && top < innerHeight - 40];
      },
      [sel, frac],
    );
    if (Math.abs(d) < 40) return;
    // Inside a sticky column the element stops moving once stuck: it is
    // where a reader will see it, so stop instead of wheeling on past it.
    still = prev !== null && onScreen && Math.abs(d - prev) < 5 ? still + 1 : 0;
    if (still >= 2) return;
    prev = d;
    await page.mouse.wheel(0, Math.max(-700, Math.min(700, d)));
    await page.waitForTimeout(260);
  }
}
async function scrollToBottom(page) {
  await page.mouse.move(200, 450);
  for (let i = 0; i < 80; i++) {
    const done = await page.evaluate(() => innerHeight + scrollY >= document.documentElement.scrollHeight - 4);
    if (done) break;
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(220);
  }
  await page.waitForTimeout(2500);
}

const headingState = (page, sel) =>
  page.evaluate((s) => {
    const h = document.querySelector(s);
    const chars = h.querySelectorAll('[data-line] [aria-hidden="true"]');
    // Real movement: a vertical offset that renders (an inline box would drop it).
    const moved = [...chars].filter((c) => !c.children.length && Math.abs(new DOMMatrix(getComputedStyle(c).transform).m42) > 4).length;
    return { label: h.getAttribute("aria-label"), chars: chars.length, moved, text: h.textContent.trim() };
  }, sel);
const eyebrowState = (page, sectionSel) =>
  page.evaluate((s) => {
    const e = document.querySelector(`${s} span.font-mono.text-emerald-400`);
    return {
      real: e.querySelector(".sr-only")?.textContent,
      scrambled: e.querySelectorAll(".invisible").length,
      font: getComputedStyle(e).fontFamily,
    };
  }, sectionSel);
const numbers = (page, sel) => page.$$eval(sel, (els) => els.map((e) => e.textContent.trim()));

// ---------------- Server HTML ----------------
{
  const html = fs.readFileSync(path.join(siteDir, "index.html"), "utf8");
  // The hero's <dd> values, between the hero and the Works section.
  const hero = html.slice(html.indexOf('id="home"'), html.indexOf('id="works"'));
  const heroStats = [...hero.matchAll(/<dd\b[^>]*>([^<]*)</g)].map((m) => m[1]);
  check("Server HTML: hero stats hold the real numbers", heroStats.length === 3 && heroStats.every((v) => /^[1-9]\d*\+?$/.test(v)), heroStats.join(", "));
  const eyebrows = [...html.matchAll(/class="sr-only">(\d\d \/ [A-Z ]+)</g)].map((m) => m[1]);
  check("Server HTML: all six eyebrows carry their real text", eyebrows.length === 6, eyebrows.join(" | "));
  check("Server HTML: section headings are plain text", html.includes(">Tech Stack.<"));
  check("Server HTML: still exactly one <h1>", (html.match(/<h1[\s>]/g) || []).length === 1);
  check("Server HTML: About bio links are present", html.includes('href="/works/zyrilo"'));
}

// ---------------- Desktop ----------------
{
  const { ctx, page } = await open("/");
  await page.mouse.move(200, 450);

  // Fonts
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      body: getComputedStyle(document.body).fontFamily,
      h1: getComputedStyle(document.querySelector("h1")).fontFamily,
      loaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => `${f.family}`),
    };
  });
  check("Body and h1 are set in Mona Sans", /Mona Sans/.test(fonts.body) && /Mona Sans/.test(fonts.h1), fonts.body.slice(0, 60));
  check("Mona Sans and Geist Mono actually load", fonts.loaded.some((f) => /Mona Sans/.test(f)) && fonts.loaded.some((f) => /Geist Mono/.test(f)), [...new Set(fonts.loaded)].join(", "));

  // Hero stats: final numbers once the entrance is over.
  await page.waitForTimeout(2500);
  const hero = await numbers(page, "#home dd");
  check("Hero stats show their real numbers (static)", hero.every((v) => /^[1-9]\d*\+?$/.test(v)), hero.join(", "));
  await shot(page, "d-hero");

  // About: counters count, words light up.
  const aboutBefore = await numbers(page, "#about dl span.tabular-nums");
  check("About counters wait at 0 before they are reached", aboutBefore.every((v) => v === "0"), aboutBefore.join(", "));
  const words = await page.evaluate(() => {
    const w = [...document.querySelectorAll("#about .word-reveal")];
    return { n: w.length, op: w.length ? +getComputedStyle(w[w.length - 1]).opacity : -1, display: w[0] && getComputedStyle(w[0]).display };
  });
  check("About bio is split into dim words", words.n > 40 && words.op < 0.5, JSON.stringify(words));
  check("…which stay inline", words.display === "inline");
  const link = await page.evaluate(() => {
    const a = document.querySelector('#about a[href="/works/zyrilo"]');
    return { deco: getComputedStyle(a).textDecorationLine, inner: a.querySelectorAll(".word-reveal").length, text: a.textContent.trim() };
  });
  check("Bio links keep their underline and text", /underline/.test(link.deco) && link.inner > 0 && link.text.length > 2, JSON.stringify(link));

  const statsSel = "#about dl span.tabular-nums";
  // Record every value from before the approach, since the count starts on entry.
  await page.evaluate((s) => {
    window.__seen = new Set();
    const t0 = performance.now();
    const f = () => {
      window.__seen.add(document.querySelector(s).textContent);
      if (performance.now() - t0 < 40000) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }, statsSel);
  await bring(page, statsSel, 0.6);
  await page.waitForTimeout(2600);
  const seen = await page.evaluate(() => [...window.__seen]);
  const aboutAfter = await numbers(page, statsSel);
  check("About counters count up through intermediate values", seen.length > 5, `${seen.length} values: ${seen.slice(0, 6).join(",")}…`);
  check("…and end on the real numbers", aboutAfter.every((v) => /^[1-9]\d*\+?$/.test(v)), aboutAfter.join(", "));

  // Word reveal mid-way, then fully lit.
  await bring(page, "#about .word-reveal", 0.65);
  await page.waitForTimeout(900);
  const wordsMid = await page.evaluate(() => [...document.querySelectorAll("#about .word-reveal")].map((w) => +getComputedStyle(w).opacity));
  const lit = wordsMid.filter((o) => o > 0.95).length;
  check("Words light up as you scroll (some lit, some dim)", lit > 0 && lit < wordsMid.length, `${lit}/${wordsMid.length} lit`);
  await shot(page, "d-about-words-mid");
  // Skills eyebrow + heading, before they are reached.
  const ebBefore = await eyebrowState(page, "#skills");
  check("Eyebrow is scrambled before it is reached", ebBefore.scrambled > 0, `${ebBefore.scrambled} scrambled of "${ebBefore.real}"`);
  check("Eyebrow is set in Geist Mono", /Geist Mono/.test(ebBefore.font), ebBefore.font.slice(0, 50));
  const hBefore = await headingState(page, "#skills-heading");
  check("Heading is split and waiting, with an aria-label", hBefore.chars > 5 && hBefore.label === "Tech Stack.", JSON.stringify(hBefore));

  // Arrive at it: mid-animation the letters are moving.
  await bring(page, "#skills-heading", 0.97);
  const hWait = await headingState(page, "#skills-heading");
  check("…still waiting just below the trigger line", hWait.chars > 5, JSON.stringify(hWait));
  await page.mouse.wheel(0, 260);
  await page.waitForTimeout(520);
  const hMid = await headingState(page, "#skills-heading");
  check("Heading letters animate in", hMid.moved > 0, `${hMid.moved}/${hMid.chars} letters transformed`);
  await shot(page, "d-skills-heading-mid", { clip: { x: 0, y: 400, width: 1440, height: 500 } });
  await page.waitForTimeout(2500);
  const hAfter = await headingState(page, "#skills-heading");
  check("…then the split is undone: plain text, no aria-label", hAfter.chars === 0 && hAfter.label === null && hAfter.text === "Tech Stack.", JSON.stringify(hAfter));
  const clip = await page.evaluate(() => {
    const l = document.querySelector("#skills-heading [data-line]");
    return getComputedStyle(l).backgroundClip || getComputedStyle(l).webkitBackgroundClip;
  });
  check("…and the gradient lettering is back on the line", clip === "text", clip);
  const ebAfter = await eyebrowState(page, "#skills");
  check("Eyebrow has decoded", ebAfter.scrambled === 0);
  await shot(page, "d-skills-heading-done", { clip: { x: 0, y: 200, width: 1440, height: 600 } });

  await scrollToBottom(page);
  const wordsEnd = await page.evaluate(() => [...document.querySelectorAll("#about .word-reveal")].map((w) => +getComputedStyle(w).opacity));
  check("…and every word is fully lit once you have read past it", wordsEnd.every((o) => o > 0.95), `${wordsEnd.filter((o) => o > 0.95).length}/${wordsEnd.length}`);

  // After a full pass: every heading restored, every eyebrow decoded.
  const all = await page.evaluate(() => ({
    splitLeft: document.querySelectorAll('[data-line] [aria-hidden="true"], [data-line][aria-hidden]').length,
    labelled: [...document.querySelectorAll("h2[aria-label]")].map((h) => h.id),
    scrambled: document.querySelectorAll("span.font-mono.text-emerald-400 .invisible").length,
    eyebrows: document.querySelectorAll("span.font-mono.text-emerald-400 .sr-only").length,
  }));
  check("After scrolling the page, no heading is left split", all.splitLeft === 0 && all.labelled.length === 0, JSON.stringify(all));
  check("…and all eyebrows have decoded", all.eyebrows >= 6 && all.scrambled === 0, JSON.stringify(all));
  await ctx.close();
}

// ---------------- Landing on a section: already on screen = no animation ----------------
{
  const { ctx, page } = await open("/#skills");
  await page.waitForTimeout(400);
  const h = await headingState(page, "#skills-heading");
  check("Arriving at #skills directly: heading is never split", h.chars === 0 && h.label === null, JSON.stringify(h));
  await ctx.close();
}

// ---------------- Reduced motion ----------------
{
  const { ctx, page } = await open("/", { reducedMotion: "reduce" });
  await page.mouse.move(200, 450);
  const state = await page.evaluate(() => ({
    split: document.querySelectorAll('[data-line] [aria-hidden="true"]').length,
    labelled: document.querySelectorAll("h2[aria-label]").length,
    words: document.querySelectorAll(".word-reveal").length,
    scrambled: document.querySelectorAll("span.font-mono.text-emerald-400 .invisible").length,
    about: [...document.querySelectorAll("#about span.tabular-nums")].map((e) => e.textContent),
  }));
  check("Reduced motion: headings are never split", state.split === 0 && state.labelled === 0, JSON.stringify(state));
  check("Reduced motion: no word dimming", state.words === 0);
  check("Reduced motion: eyebrows show plain text", state.scrambled === 0);
  check("Reduced motion: About numbers are real before they are reached", state.about.every((v) => /^[1-9]\d*\+?$/.test(v)), state.about.join(", "));
  await ctx.close();
}

// ---------------- First visit: hero counters wait for the intro ----------------
{
  const { ctx, page } = await open("/", {}, { skipIntro: false, early: true });
  const during = await page.evaluate(() => ({
    intro: document.documentElement.dataset.intro,
    stats: [...document.querySelectorAll("#home dd")].map((e) => e.textContent),
  }));
  await page.waitForTimeout(6000);
  const after = await page.evaluate(() => ({
    intro: document.documentElement.dataset.intro,
    stats: [...document.querySelectorAll("#home dd")].map((e) => e.textContent),
  }));
  check(
    "First visit: hero stats are real numbers throughout",
    during.intro === "play" && [...during.stats, ...after.stats].every((v) => /^[1-9]\d*\+?$/.test(v)),
    `${JSON.stringify(during)} → ${JSON.stringify(after)}`,
  );
  await ctx.close();
}

// ---------------- Phone ----------------
{
  const { ctx, page } = await open("/", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await shot(page, "m-hero");
  // Touch devices: Lenis leaves native scrolling alone, so scroll natively.
  const widths = [];
  let lastShot = false;
  for (let i = 0; i < 80; i++) {
    const s = await page.evaluate(() => {
      window.scrollBy(0, 500);
      return { w: document.documentElement.scrollWidth, end: innerHeight + scrollY >= document.documentElement.scrollHeight - 4 };
    });
    widths.push(s.w);
    await page.waitForTimeout(160);
    if (!lastShot) {
      const top = await page.evaluate(() => document.querySelector("#skills-heading").getBoundingClientRect().top);
      if (top < 700 && top > 300) {
        await page.waitForTimeout(250);
        await shot(page, "m-skills-heading-mid");
        lastShot = true;
      }
    }
    if (s.end) break;
  }
  await page.waitForTimeout(2500);
  check("Phone: nothing overflows sideways while text is split", Math.max(...widths) <= 390, `max scrollWidth ${Math.max(...widths)}`);
  const end = await page.evaluate(() => ({
    split: document.querySelectorAll('[data-line] [aria-hidden="true"]').length,
    scrambled: document.querySelectorAll("span.font-mono.text-emerald-400 .invisible").length,
    about: [...document.querySelectorAll("#home dd, #about span.tabular-nums")].filter((e) => e.getClientRects().length).map((e) => e.textContent),
  }));
  check("Phone: headings restored, eyebrows decoded, counters final", end.split === 0 && end.scrambled === 0 && end.about.every((v) => /^[1-9]\d*\+?$/.test(v)), JSON.stringify(end));
  await page.evaluate(() => document.querySelector("#about").scrollIntoView());
  await page.waitForTimeout(600);
  await shot(page, "m-about");
  await ctx.close();
}

check("No console errors or page errors", errors.length === 0, errors.slice(0, 5).join(" || "));
await finish();
