// Shared set-up for the site checks: serves the static build, starts Chrome,
// and keeps the PASS / FAIL tally. See tests/site/run.mjs.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import handler from "serve-handler";
import { chromium } from "playwright-core";

/**
 * The machine running the checks says nothing about a visitor's device, so
 * every page sees a mid-range one: 8 cores and 8 GB. Otherwise a 4-core CI
 * runner would take the low-end path (native scrolling, slower light rays)
 * and the checks written for smooth scrolling would test something else.
 * A check that wants the low-end path sets sessionStorage "native-scroll".
 */
const DEVICE = () => {
  Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 8 });
  Object.defineProperty(navigator, "deviceMemory", { get: () => 8 });
};

/**
 * Usage, at the top of a suite:
 *   const { PORT, browser, check, errors, shot, siteDir, shotsDir, finish } = await harness();
 * and `await finish()` at the end. A suite is run as
 *   node tests/site/<suite>.mjs <siteDir> <shotsDir>
 */
export async function harness() {
  const [siteDir = "out", shotsDir = path.join("test-results", path.basename(process.argv[1], ".mjs"))] = process.argv.slice(2);
  if (!fs.existsSync(path.join(siteDir, "index.html"))) {
    console.error(`No build in ${siteDir}: run "npm run build" first.`);
    process.exit(2);
  }
  fs.mkdirSync(shotsDir, { recursive: true });

  const server = http.createServer((req, res) => handler(req, res, { public: siteDir, cleanUrls: true }));
  await new Promise((resolve) => server.listen(0, resolve));
  const PORT = server.address().port;

  // CHROME_PATH picks a particular browser; otherwise the installed Chrome.
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }),
  });
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (options) => {
    const ctx = await newContext(options);
    await ctx.addInitScript(DEVICE);
    return ctx;
  };

  let failures = 0;
  const check = (name, ok, detail = "") => {
    if (!ok) failures++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  };
  const errors = [];
  const shot = (page, name, options = {}) => page.screenshot({ path: path.join(shotsDir, `${name}.png`), ...options });

  const finish = async () => {
    await browser.close();
    server.close();
    console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
    process.exit(failures ? 1 : 0);
  };

  return { PORT, browser, check, errors, shot, siteDir, shotsDir, finish };
}

/** Scrolls to an absolute Y the way a reader would: wheel, then let smooth scrolling settle. */
export async function wheelTo(page, target) {
  await page.mouse.move(700, 450);
  for (let round = 0; round < 4; round++) {
    for (let i = 0; i < 60; i++) {
      const d = Math.round(target - (await page.evaluate(() => scrollY)));
      if (Math.abs(d) < 6) break;
      await page.mouse.wheel(0, Math.max(-800, Math.min(800, d)));
      await page.waitForTimeout(160);
    }
    await page.waitForTimeout(1400);
    if (Math.abs(target - (await page.evaluate(() => scrollY))) < 6) break;
  }
}

/**
 * Waits for the page to settle after loading: the animation setups have run
 * and smooth scrolling has taken over (it starts only then), or the page is
 * on native scrolling for good (reduced motion, or the low-end path).
 */
export async function settle(page, timeout = 15000) {
  await page
    .waitForFunction(
      () =>
        document.documentElement.classList.contains("lenis") ||
        document.documentElement.dataset.motion === "reduce" ||
        matchMedia("(prefers-reduced-motion: reduce)").matches ||
        sessionStorage.getItem("native-scroll") === "1",
      null,
      { timeout },
    )
    .catch(() => {});
}

/** Waits until smooth scrolling has taken over (it starts once the page has settled). */
export async function waitForLenis(page, timeout = 15000) {
  await page.waitForFunction(() => document.documentElement.classList.contains("lenis"), null, { timeout });
}
