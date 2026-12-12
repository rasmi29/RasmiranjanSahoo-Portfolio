// Checks for the quick menu, the "Reduce motion" switch, the project cover
// morph, where pages start after a navigation, and how the page boots.
// usage: node tests/site/features.mjs [siteDir=out] [shotsDir]
import fs from "node:fs";
import path from "node:path";
import { harness, settle } from "./harness.mjs";

const { PORT, browser, check, errors, shot, siteDir, finish } = await harness();
const BASE = `http://localhost:${PORT}`;
const DESKTOP = { viewport: { width: 1440, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

async function open(url, { context = DESKTOP, init, wait = true } = {}) {
  const ctx = await browser.newContext(context);
  await ctx.addInitScript(() => sessionStorage.setItem("intro-seen", "1"));
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${url}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${url}: ${m.text()}`));
  await page.goto(BASE + url, { waitUntil: wait ? "networkidle" : "load" });
  if (wait) await settle(page);
  return { ctx, page };
}
const scrollYOf = (page) => page.evaluate(() => Math.round(scrollY));
const dialog = '[role="dialog"][aria-label="Quick menu"]';
const footerSwitch = 'footer button[role="switch"]';

// ---------------- Boot ----------------
{
  const html = fs.readFileSync(path.join(siteDir, "index.html"), "utf8");
  check("Server HTML: no <style> tags (component CSS ships in the stylesheet)", !/<style[\s>]/.test(html));

  const { ctx, page } = await open("/", {
    wait: false,
    init: () => {
      window.__boot = { styles: 0 };
      new MutationObserver((ms) => {
        for (const m of ms) for (const n of m.addedNodes) if (n.nodeName === "STYLE") window.__boot.styles++;
      }).observe(document, { childList: true, subtree: true });
      const t0 = performance.now();
      const poll = () => {
        const now = Math.round(performance.now() - t0);
        if (window.__boot.split === undefined && document.querySelector(".word-reveal")) window.__boot.split = now;
        if (window.__boot.lenis === undefined && document.documentElement?.classList.contains("lenis")) window.__boot.lenis = now;
        if (now < 20000) setTimeout(poll, 20);
      };
      poll();
    },
  });
  // Scroll straight away: until the page has settled it scrolls natively.
  await page.mouse.move(700, 450);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(700);
  check("Scrolling right after load moves the page", (await scrollYOf(page)) > 100, `at ${await scrollYOf(page)}`);
  await page.evaluate(() => scrollTo(0, 0));
  await settle(page);
  await page.waitForTimeout(500);
  const boot = await page.evaluate(() => window.__boot);
  check("No stylesheet is added while the page hydrates", boot.styles === 0, `${boot.styles} <style> added`);
  check("Smooth scrolling starts only after the animation setups", boot.lenis !== undefined && boot.split !== undefined && boot.lenis > boot.split, JSON.stringify(boot));
  await ctx.close();
}

// The About bio starts dim at the top of the page, on every load. (A staggered
// fromTo on a scrubbed trigger used to skip its start state now and then.)
{
  const results = [];
  for (let i = 0; i < 3; i++) {
    const { ctx, page } = await open("/");
    await page.waitForTimeout(600);
    results.push(await page.evaluate(() => {
      const w = [...document.querySelectorAll("#about .word-reveal")];
      return w.length ? +getComputedStyle(w[w.length - 1]).opacity : -1;
    }));
    await ctx.close();
  }
  check("About bio starts dim at the top of the page, every load", results.every((o) => o >= 0 && o < 0.5), results.join(", "));
}

// ---------------- Quick menu ----------------
{
  const { ctx, page } = await open("/");
  await page.keyboard.press("Control+k");
  await page.waitForSelector(dialog, { timeout: 8000 });
  await page.waitForTimeout(300);
  const opened = await page.evaluate(() => ({
    focus: document.activeElement?.getAttribute("role"),
    options: document.querySelectorAll('[role="option"]').length,
    groups: [...document.querySelectorAll('[role="group"]')].map((g) => document.getElementById(g.getAttribute("aria-labelledby"))?.textContent),
    locked: getComputedStyle(document.body).position,
  }));
  check("Ctrl+K opens the quick menu with focus in the search field", opened.focus === "combobox" && opened.options > 20, JSON.stringify(opened));
  check("…its results are grouped for screen readers", ["Pages", "Actions", "Projects"].every((g) => opened.groups.includes(g)), opened.groups.join(", "));
  check("…and the page behind it is locked", opened.locked === "fixed", opened.locked);
  await shot(page, "quick-menu");

  await page.keyboard.type("bookiee");
  await page.waitForTimeout(150);
  const first = await page.evaluate(() => {
    const input = document.activeElement;
    const active = document.getElementById(input.getAttribute("aria-activedescendant"));
    return active?.textContent ?? "";
  });
  check("Typing filters, best match first (and announced as active)", /Bookiee/.test(first), first);
  await page.keyboard.press("ArrowDown");
  const moved = await page.evaluate(() => document.getElementById(document.activeElement.getAttribute("aria-activedescendant"))?.textContent ?? "");
  check("Arrow keys move through the results", moved !== first && moved.length > 0, moved);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  check("Escape closes it and unlocks the page", !(await page.$(dialog)) && (await page.evaluate(() => getComputedStyle(document.body).position)) !== "fixed");

  await page.click('button[aria-label="Search the site"]');
  await page.waitForSelector(dialog);
  await page.keyboard.type("all projects");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/projects", { timeout: 8000 }).catch(() => {});
  check("The header button opens it, and Enter goes to the page", new URL(page.url()).pathname === "/projects", new URL(page.url()).pathname);
  check("…starting at the top of the new page", (await scrollYOf(page)) === 0, `at ${await scrollYOf(page)}`);
  await ctx.close();
}

// ---------------- Reduce motion switch ----------------
{
  const { ctx, page } = await open("/");
  const before = await page.evaluate(() => ({
    lenis: document.documentElement.classList.contains("lenis"),
    words: document.querySelectorAll(".word-reveal").length,
  }));
  await page.click(footerSwitch);
  await page.waitForTimeout(700);
  const on = await page.evaluate((sel) => ({
    attr: document.documentElement.dataset.motion,
    checked: document.querySelector(sel).getAttribute("aria-checked"),
    lenis: document.documentElement.classList.contains("lenis"),
    words: document.querySelectorAll(".word-reveal").length,
    zoom: document.querySelector("[data-stack-zoom]").style.transform,
  }), footerSwitch);
  check("Before: smooth scrolling and split text", before.lenis && before.words > 40, JSON.stringify(before));
  check("Switching it on stops smooth scrolling and undoes the GSAP effects", on.attr === "reduce" && on.checked === "true" && !on.lenis && on.words === 0 && on.zoom === "", JSON.stringify(on));
  await page.reload({ waitUntil: "networkidle" });
  await settle(page);
  await page.waitForTimeout(800);
  const kept = await page.evaluate(() => ({
    attr: document.documentElement.dataset.motion,
    heroAnimation: getComputedStyle(document.querySelector(".hero-in")).animationName,
    words: document.querySelectorAll(".word-reveal").length,
  }));
  check("…it is remembered, and the CSS entrances stay still from the first frame", kept.attr === "reduce" && kept.heroAnimation === "none" && kept.words === 0, JSON.stringify(kept));
  await page.click(footerSwitch);
  await settle(page);
  await page.waitForTimeout(800);
  const off = await page.evaluate(() => ({
    attr: document.documentElement.dataset.motion ?? null,
    lenis: document.documentElement.classList.contains("lenis"),
    words: document.querySelectorAll(".word-reveal").length,
  }));
  check("Switching it off brings everything back without a reload", off.attr === null && off.lenis && off.words > 40, JSON.stringify(off));
  await ctx.close();
}
{
  const { ctx, page } = await open("/", { context: { ...DESKTOP, reducedMotion: "reduce" } });
  const sw = await page.evaluate((sel) => {
    const b = document.querySelector(sel);
    return { checked: b.getAttribute("aria-checked"), disabled: b.getAttribute("aria-disabled") };
  }, footerSwitch);
  check("With the device set to reduce motion, the switch shows on and locked", sw.checked === "true" && sw.disabled === "true", JSON.stringify(sw));
  await ctx.close();
}
{
  const { ctx, page } = await open("/", { context: PHONE });
  await page.click('button[aria-label="Open menu"]');
  await page.waitForSelector('#mobile-menu button[role="switch"]', { timeout: 5000 }).catch(() => {});
  check("Phone: the menu has the switch", !!(await page.$('#mobile-menu button[role="switch"]')));
  await ctx.close();
}

// ---------------- Cover morph and where pages start ----------------
for (const native of [false, true]) {
  const label = native ? "Native scrolling" : "Smooth scrolling";
  const { ctx, page } = await open("/", { init: native ? () => sessionStorage.setItem("native-scroll", "1") : undefined });
  await page.evaluate(() => {
    window.__morph = [];
    const start = document.startViewTransition?.bind(document);
    if (!start) return;
    document.startViewTransition = (...args) => {
      const t = start(...args);
      t.ready
        .then(() => window.__morph.push(...document.getAnimations().map((a) => a.effect?.pseudoElement).filter(Boolean)))
        .catch(() => {});
      return t;
    };
  });
  await page.evaluate(() => document.querySelector("[data-project-stack] li a").scrollIntoView({ block: "center" }));
  await page.waitForTimeout(1200);
  const from = await scrollYOf(page);
  const target = await page.evaluate(() => {
    const a = document.querySelector("[data-project-stack] li a");
    const r = a.getBoundingClientRect();
    return { x: r.left + 60, y: r.top + 80 };
  });
  await page.mouse.click(target.x, target.y);
  await page.waitForURL("**/works/**", { timeout: 8000 });
  const slug = new URL(page.url()).pathname.split("/").pop();
  await page.waitForTimeout(1200);
  const morph = await page.evaluate(() => window.__morph);
  if (!native) {
    check("A project card's picture morphs into the project page's cover", morph.includes(`::view-transition-group(project-cover-${slug})`), morph.slice(0, 4).join(", "));
    await shot(page, "after-morph");
  }
  check(`${label}: a link opens the new page at its top`, (await scrollYOf(page)) === 0, `from ${from}, now ${await scrollYOf(page)}`);
  await page.goBack();
  await page.waitForURL(BASE + "/");
  await page.waitForTimeout(1500);
  const back = await scrollYOf(page);
  check(`${label}: Back returns to your place`, Math.abs(back - from) <= 8, `left at ${from}, back at ${back}`);
  await ctx.close();
}

check("No console errors or page errors", errors.length === 0, [...new Set(errors)].slice(0, 5).join(" || "));
await finish();
