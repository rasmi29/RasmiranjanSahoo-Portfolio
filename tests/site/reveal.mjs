// Phase 6 checks: scroll reveals on GSAP (Reveal / useReveal), the CSS title
// entrance on inner pages, the GSAP scroll progress bar.
// usage: node tests/site/reveal.mjs [siteDir=out] [shotsDir]
import fs from "node:fs";
import path from "node:path";
import { harness, settle } from "./harness.mjs";

const { PORT, browser, check, errors, siteDir, finish } = await harness();
async function open(url, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  await ctx.addInitScript(() => sessionStorage.setItem("intro-seen", "1"));
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${url}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/404 \(Not Found\)/.test(m.text()) && errors.push(`${url}: ${m.text()}`));
  await page.goto(`http://localhost:${PORT}${url}`, { waitUntil: "networkidle" });
  await settle(page);
  await page.waitForTimeout(1500);
  return { ctx, page };
}
async function wheelToBottom(page) {
  await page.mouse.move(700, 450);
  for (let i = 0; i < 120; i++) {
    if (await page.evaluate(() => innerHeight + scrollY >= document.documentElement.scrollHeight - 4)) break;
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(140);
  }
  await page.waitForTimeout(2000);
}
/** Elements in <main> that GSAP or framer left hidden by inline style. */
const hiddenLeft = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("main *")]
      // The hero's content fades out on purpose as it scrolls away.
      .filter((e) => e.style.opacity === "0" && !e.closest("[aria-hidden='true'], [data-hero-content], [data-hero-id]") && e.getBoundingClientRect().height > 0)
      .map((e) => `${e.tagName}.${(e.className.baseVal ?? e.className).toString().split(" ")[0]}`)
      .slice(0, 8),
  );

// ---------------- Server HTML: nothing revealed later is hidden in the HTML ----------------
{
  const count = (p) => (fs.readFileSync(path.join(siteDir, `${p}.html`), "utf8").match(/opacity:0[;"]/g) || []).length;
  const pages = ["about", "works", "projects", "writing", "contact", "works/zyrilo", "works/bookiee", "works/wayline-landing", "404"];
  const counts = pages.map((p) => `${p}=${count(p)}`);
  check("Server HTML: inner pages carry no opacity:0", pages.every((p) => count(p) === 0), counts.join(" "));
  check("Server HTML: home has only the loader line at opacity:0", count("index") <= 1, `index=${count("index")}`);
  const html = fs.readFileSync(path.join(siteDir, "about.html"), "utf8");
  const home = fs.readFileSync(path.join(siteDir, "index.html"), "utf8");
  const gap = home.match(/Engineer\.<\/span><\/span>(.{0,20}?)<span/);
  check("Server HTML: multi-line headings keep a space between lines", !!gap && /^(<!-- -->)? (<!-- -->)?$/.test(gap[1]), gap ? JSON.stringify(gap[1]) : "no match");
  check("Server HTML: inner-page titles use the CSS entrance", html.includes('class="title-line"') && fs.readFileSync(path.join(siteDir, "works/bookiee.html"), "utf8").includes("title-line"));
}

// ---------------- No JS: everything is readable ----------------
{
  const { ctx, page } = await open("/works/bookiee", { javaScriptEnabled: false });
  await page.waitForTimeout(1500);
  const dim = await page.evaluate(() =>
    [...document.querySelectorAll("main h1, main h2, main p, main li, main dd")].filter((e) => +getComputedStyle(e).opacity < 0.99).length,
  );
  check("No JS: case study text is all visible", dim === 0, `${dim} dim`);
  await ctx.close();
}

// ---------------- Motion: below-the-fold blocks rise in as they scroll in ----------------
{
  const { ctx, page } = await open("/works/bookiee");
  const before = await page.evaluate(() => {
    const items = [...document.querySelectorAll("#more ~ ul > li")];
    return { n: items.length, hidden: items.filter((e) => getComputedStyle(e).opacity === "0").length };
  });
  check("Case study: 'More work' rows wait hidden below the fold", before.n > 0 && before.hidden === before.n, JSON.stringify(before));
  const topBefore = await page.evaluate(() => getComputedStyle(document.querySelector("header h1 .title-line")).transform);
  check("Case study: the title line has finished rising", topBefore === "none" || topBefore === "matrix(1, 0, 0, 1, 0, 0)", topBefore);
  await wheelToBottom(page);
  const after = await page.evaluate(() => [...document.querySelectorAll("#more ~ ul > li")].map((e) => +getComputedStyle(e).opacity));
  check("…and are fully shown after scrolling past", after.every((o) => o === 1), after.join(","));
  check("Case study: nothing left hidden after a full scroll", (await hiddenLeft(page)).length === 0, (await hiddenLeft(page)).join(" "));
  const bar = await page.evaluate(() => {
    const b = document.querySelector("body > div[aria-hidden='true'].fixed, div.fixed.origin-left");
    return b && { opacity: getComputedStyle(b).opacity, m: getComputedStyle(b).transform };
  });
  check("Scroll progress bar is shown and full at the bottom", bar && bar.opacity === "1" && /^matrix\(0\.9[5-9]|^matrix\(1,/.test(bar.m), JSON.stringify(bar));
  await ctx.close();
}

// ---------------- Home: every reveal ends up shown ----------------
{
  const { ctx, page } = await open("/");
  const hiddenAtLoad = await page.evaluate(() => document.querySelectorAll("#skills article[style*='opacity: 0'], #writing li[style*='opacity: 0']").length);
  check("Home: Skills cards and Writing items wait hidden below the fold", hiddenAtLoad > 0, `${hiddenAtLoad}`);
  await wheelToBottom(page);
  const left = await hiddenLeft(page);
  check("Home: nothing left hidden after a full scroll", left.length === 0, left.join(" "));
  const chips = await page.evaluate(() => [...document.querySelectorAll("#skills article ul > li")].filter((e) => getComputedStyle(e).opacity !== "1").length);
  check("Home: every skill chip has popped in", chips === 0, `${chips} not shown`);
  await ctx.close();
}

// ---------------- Reduced motion: nothing is ever hidden ----------------
{
  const { ctx, page } = await open("/", { reducedMotion: "reduce" });
  const hidden = await page.evaluate(() => [...document.querySelectorAll("#skills article, #writing li, #contact a, footer .grid > div")].filter((e) => getComputedStyle(e).opacity !== "1").length);
  check("Reduced motion: below-the-fold blocks are shown from the start", hidden === 0, `${hidden} hidden`);
  const bar = await page.evaluate(() => getComputedStyle(document.querySelector("div.fixed.origin-left")).opacity);
  check("Reduced motion: no scroll progress bar", bar === "0", bar);
  await ctx.close();
  const inner = await open("/works", { reducedMotion: "reduce" });
  const anim = await inner.page.evaluate(() => getComputedStyle(document.querySelector(".title-line")).animationName);
  check("Reduced motion: inner-page titles don't animate", anim === "none", anim);
  await inner.ctx.close();
}

check("No console errors or page errors", errors.length === 0, [...new Set(errors)].slice(0, 5).join(" || "));
await finish();
