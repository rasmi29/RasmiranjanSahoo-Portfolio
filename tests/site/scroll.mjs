// Behaviour checks for the Lenis/GSAP scroll foundation, against the static export.
// usage: node tests/site/scroll.mjs [siteDir=out] [shotsDir]
import path from "node:path";
import { harness, settle } from "./harness.mjs";

const { PORT, browser, check, errors, shotsDir, finish } = await harness();
const BASE = `http://localhost:${PORT}`;

async function open(url, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  await ctx.addInitScript(() => sessionStorage.setItem("intro-seen", "1"));
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${url}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${url}: ${m.text()}`));
  await page.goto(BASE + url, { waitUntil: "networkidle" });
  await settle(page);
  await page.waitForTimeout(1200);
  return { ctx, page };
}
const y = (page) => page.evaluate(() => Math.round(window.scrollY));
/** scrollY every frame for `ms`. */
const sample = (page, ms) =>
  page.evaluate(
    (ms) =>
      new Promise((done) => {
        const out = [];
        const t0 = performance.now();
        const f = () => {
          out.push(Math.round(window.scrollY));
          if (performance.now() - t0 < ms) requestAnimationFrame(f);
          else done(out);
        };
        requestAnimationFrame(f);
      }),
    ms,
  );
const topOf = (page, sel) => page.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().top + window.scrollY), sel);

// ---------------- Desktop ----------------
{
  const { ctx, page } = await open("/");
  check("Lenis is running (html.lenis)", await page.evaluate(() => document.documentElement.classList.contains("lenis")));
  // Let the hero's WebGL light finish mounting first: headless Chrome draws it
  // on the CPU, which drops frames for a moment and would hide the easing.
  await page.waitForFunction(() => document.querySelector("[data-hero-bg] canvas"), null, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(1500);

  // Wheel: the page should glide over several frames, not jump.
  await page.mouse.move(720, 450);
  const before = await y(page);
  const samplesP = sample(page, 900);
  await page.mouse.wheel(0, 800);
  const s = await samplesP;
  const distinct = new Set(s).size;
  const after = await y(page);
  // A native wheel jump shows two positions (before, after). Headless Chrome
  // composites on the CPU and manages only 10-25 frames in this window, so
  // the bar is "several steps", not a frame rate.
  check("Wheel scroll is eased over many frames", distinct >= 5 && after > before + 400, `${distinct} distinct positions, ${before}→${after}`);

  // Hero CTA (#works): eases there, no snap-and-return, hash updated.
  await page.waitForTimeout(1500); // let the wheel glide settle first
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  const target = await topOf(page, "#works");
  const pathP = sample(page, 1600);
  await page.click('#home a[href="#works"]');
  const p = await pathP;
  const monotonic = p.every((v, i) => i === 0 || v >= p[i - 1] - 1);
  const end = await y(page);
  check("Hero 'View Case Studies' glides down without a jump back", monotonic && new Set(p).size > 10, `${new Set(p).size} steps, first ${p.slice(0, 4).join(",")}`);
  check("…and lands on #works", Math.abs(end - target) <= 4, `at ${end}, section at ${target}`);
  check("…and the URL has #works", (await page.evaluate(() => location.hash)) === "#works");

  // Header hides on the way down: framer's useScroll still fed by real scroll.
  const headerHidden = await page.evaluate(() => getComputedStyle(document.querySelector("header")).transform);
  check("Header still hides on scroll down (framer useScroll works)", headerHidden !== "none" && headerHidden !== "matrix(1, 0, 0, 1, 0, 0)", headerHidden);

  // Header nav (Skills). Scroll up a little first so the header comes back.
  await page.mouse.wheel(0, -200);
  await page.waitForTimeout(900);
  const skills = await topOf(page, "#skills");
  await page.click('nav[aria-label="Main"] a[href="/#skills"]');
  await page.waitForTimeout(1700);
  check("Header 'Skills' scrolls to the section", Math.abs((await y(page)) - skills) <= 4, `at ${await y(page)}, section at ${skills}`);

  // Resume overlay: locks the page, scrolls itself, restores the place.
  await page.evaluate(() => window.scrollTo(0, 2400));
  await page.waitForTimeout(600);
  const placed = await y(page);
  await page.mouse.wheel(0, -200); // bring the header back
  await page.waitForTimeout(900);
  const placedNow = await y(page);
  await page.click('nav[aria-label="Main"] >> text=Resume');
  await page.waitForTimeout(900);
  const dialog = page.locator('[role="dialog"][aria-labelledby="resume-dialog-title"]');
  check("Resume overlay opens and Lenis stops", (await dialog.count()) === 1 && (await page.evaluate(() => document.documentElement.classList.contains("lenis-stopped"))));
  await page.mouse.move(720, 600);
  const innerBefore = await dialog.evaluate((el) => el.scrollTop);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(600);
  const innerAfter = await dialog.evaluate((el) => el.scrollTop);
  check("Wheel scrolls the résumé, not the page behind", innerAfter > innerBefore, `overlay scrollTop ${innerBefore}→${innerAfter}`);
  await page.screenshot({ path: path.join(shotsDir, "resume-open.png") });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(900);
  const restored = await y(page);
  check("Closing the résumé puts you back where you were", Math.abs(restored - placedNow) <= 2, `was ${placedNow} (from ${placed}), now ${restored}`);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(900);
  const afterUnlock = await y(page);
  check("Wheel works after closing, from the same place (no jump to top)", afterUnlock > restored + 100, `${restored}→${afterUnlock}`);

  // Back to top.
  await page.click('button[aria-label="Back to top"]');
  await page.waitForTimeout(1700);
  check("Back to top returns to the top", (await y(page)) <= 2, `at ${await y(page)}`);
  await ctx.close();
}

// ---------------- Phone ----------------
{
  const { ctx, page } = await open("/", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await page.evaluate(() => window.scrollTo(0, 1200));
  await page.waitForTimeout(500);
  await page.evaluate(() => window.scrollTo(0, 1100)); // scrolling up brings the header back
  await page.waitForTimeout(600);
  await page.tap('button[aria-label="Open menu"]');
  await page.waitForTimeout(700);
  check("Phone: menu opens and the page is pinned", await page.evaluate(() => document.body.style.position === "fixed"));
  const writing = await page.evaluate(() => {
    // Measured while pinned would be wrong; compute from the stored offset.
    const top = parseFloat(document.body.style.top) || 0;
    return Math.round(document.querySelector("#writing").getBoundingClientRect().top - top);
  });
  await page.tap('#mobile-menu a[href="/writing"]');
  await page.waitForTimeout(1900);
  check("Phone: menu link closes the menu and scrolls to Writing", Math.abs((await y(page)) - writing) <= 4 && (await page.locator("#mobile-menu").count()) === 0, `at ${await y(page)}, section at ${writing}`);
  await page.screenshot({ path: path.join(shotsDir, "phone-after-menu.png") });
  await ctx.close();
}

// ---------------- Reduced motion ----------------
{
  const { ctx, page } = await open("/", { reducedMotion: "reduce" });
  const target = await topOf(page, "#works");
  await page.click('#home a[href="#works"]');
  await page.waitForTimeout(120);
  check("Reduced motion: anchor jumps straight there", Math.abs((await y(page)) - target) <= 4, `at ${await y(page)} after 120ms, section at ${target}`);
  await ctx.close();
}

// ---------------- Other pages ----------------
for (const url of ["/about", "/works/zyrilo", "/projects"]) {
  const { ctx, page } = await open(url);
  await page.mouse.move(720, 450);
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(1200);
  check(`${url}: smooth scroll works`, (await y(page)) > 500, `at ${await y(page)}`);
  await ctx.close();
}

// ---------------- Hero background (light rays) ----------------
{
  const { ctx, page } = await open("/");
  await page.waitForTimeout(2500);
  check("Hero: light rays canvas mounted (repeat visit)", (await page.locator("#home canvas").count()) === 1);
  await page.mouse.move(900, 300);
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(shotsDir, "hero-desktop.png") });
  await ctx.close();
}
{
  // First visit: the intro curtain plays; the light rays must wait for it.
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`first-visit: ${e.message}`));
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);
  const during = await page.evaluate(() => ({ intro: document.documentElement.dataset.intro, canvas: document.querySelectorAll("#home canvas").length }));
  await page.waitForTimeout(4000);
  const after = await page.evaluate(() => ({ intro: document.documentElement.dataset.intro, canvas: document.querySelectorAll("#home canvas").length }));
  check("Hero: light rays waits for the intro curtain, then mounts", during.intro === "play" && during.canvas === 0 && after.intro !== "play" && after.canvas === 1, `during ${JSON.stringify(during)}, after ${JSON.stringify(after)}`);
  await ctx.close();
}
{
  const { ctx, page } = await open("/", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await page.waitForTimeout(2500);
  check("Hero: light rays renders on a phone", (await page.locator("#home canvas").count()) === 1);
  await page.screenshot({ path: path.join(shotsDir, "hero-phone.png") });
  await ctx.close();
}
{
  const { ctx, page } = await open("/", { reducedMotion: "reduce" });
  await page.waitForTimeout(2500);
  check("Hero: reduced motion still shows the light rays (as a still frame)", (await page.locator("#home canvas").count()) === 1);
  await page.screenshot({ path: path.join(shotsDir, "hero-reduced-motion.png") });
  await ctx.close();
}

check("No console errors or page errors", errors.length === 0, [...new Set(errors)].slice(0, 5).join(" || "));
await finish();
