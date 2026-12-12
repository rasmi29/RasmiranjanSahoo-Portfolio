// Phase 3 checks: hero scroll-out, stacked Works cards, Spotlight Cards.
// usage: node tests/site/stack.mjs [siteDir=out] [shotsDir]
import { harness, settle } from "./harness.mjs";

const { PORT, browser, check, errors, shot, finish } = await harness();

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
/** Scroll to an absolute Y the way a reader would: wheel, then let Lenis settle. */
async function wheelTo(page, target) {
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
const stackState = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("[data-project-stack] > li")].map((li) => {
      const card = li.querySelector("[data-stack-card]");
      const r = card.getBoundingClientRect();
      return {
        top: Math.round(li.getBoundingClientRect().top),
        pin: parseFloat(getComputedStyle(li).top),
        scale: +new DOMMatrix(getComputedStyle(card).transform).a.toFixed(3),
        dim: +(+getComputedStyle(li.querySelector("[data-stack-dim]")).opacity).toFixed(2),
        bottom: Math.round(r.bottom),
        h: Math.round(card.offsetHeight),
      };
    }),
  );
const listTop = (page) => page.evaluate(() => Math.round(document.querySelector("[data-project-stack]").getBoundingClientRect().top + scrollY));
const step = (page) =>
  page.evaluate(() => {
    const l = document.querySelector("[data-project-stack]");
    return l.children[0].offsetHeight + parseFloat(getComputedStyle(l).rowGap);
  });

for (const vp of [
  { name: "desktop", opts: {} },
  { name: "laptop", opts: { viewport: { width: 1280, height: 720 } } },
  { name: "phone", opts: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
]) {
  const { ctx, page } = await open("/", vp.opts);
  const phone = vp.name === "phone";
  const H = await page.evaluate(() => innerHeight);
  const go = phone ? async (y) => { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(900); } : (y) => wheelTo(page, y);

  // Hero scroll-out
  const heroH = await page.evaluate(() => document.getElementById("home").offsetHeight);
  await go(Math.round(heroH * 0.45));
  const hero = await page.evaluate(() => {
    const m = (s) => new DOMMatrix(getComputedStyle(document.querySelector(s)).transform);
    return {
      scale: +m("[data-hero-content]").a.toFixed(3),
      opacity: +(+getComputedStyle(document.querySelector("[data-hero-content]")).opacity).toFixed(2),
      first: Math.round(m('[data-hero-line="first"]').e),
      last: Math.round(m('[data-hero-line="last"]').e),
    };
  });
  check(`${vp.name}: hero content shrinks and fades as it scrolls out`, hero.scale < 0.98 && hero.opacity < 0.9, JSON.stringify(hero));
  check(`${vp.name}: the name lines slide apart`, hero.first < -5 && hero.last > 5, `${hero.first} / ${hero.last}`);
  await shot(page, `${vp.name}-hero-out`);

  // Works sheet overlaps the hero's foot.
  const sheet = await page.evaluate(() => {
    const w = document.getElementById("works").getBoundingClientRect();
    const h = document.getElementById("home").getBoundingClientRect();
    return { overlap: Math.round(h.bottom - w.top), radius: getComputedStyle(document.getElementById("works")).borderTopLeftRadius };
  });
  const under = await page.evaluate(() => {
    const w = document.getElementById("works").getBoundingClientRect();
    const hit = document.elementFromPoint(innerWidth / 2, w.top + 20);
    return document.getElementById("works").contains(hit);
  });
  check(`${vp.name}: the sheet paints above the sinking hero`, under);
  check(`${vp.name}: Works rides over the hero with a rounded top`, sheet.overlap >= 39 && parseFloat(sheet.radius) >= 39, JSON.stringify(sheet));

  // Phones swipe through the company projects instead of piling them up.
  if (phone) {
    await page.evaluate(() => document.getElementById("works-company").scrollIntoView({ block: "start" }));
    await page.waitForTimeout(900);
    const row = await page.evaluate(() => {
      const part = document.getElementById("works-company").closest("section");
      const el = [...part.querySelectorAll("div")].find((d) => getComputedStyle(d).scrollSnapType.startsWith("x"));
      if (!el) return { stack: !!document.querySelector("[data-project-stack]"), row: false };
      const before = el.scrollLeft;
      el.scrollBy({ left: el.clientWidth, behavior: "instant" });
      return { stack: !!document.querySelector("[data-project-stack]"), row: true, cards: el.children.length, swipes: el.scrollLeft > before };
    });
    check("phone: company projects are a row to swipe, not a pile", !row.stack && row.row && row.cards >= 5 && row.swipes, JSON.stringify(row));
    await shot(page, "phone-company-row");
  }

  // Stack (md and up): every card fits on screen while pinned.
  let LT = 0, S = 0, n = 0, lastPin = 0;
  if (!phone) {
  LT = await listTop(page);
  S = await step(page);
  n = (await stackState(page)).length;
  check(`${vp.name}: five led projects in the stack`, n === 5, `${n}`);
  lastPin = (await stackState(page))[n - 1].pin;
  await go(LT + S * (n - 1) - lastPin + 40); // last card pinned, inside the hold
  await page.waitForTimeout(400);
  const end = await stackState(page);
  const pinned = end.every((c) => Math.abs(c.top - c.pin) <= 2);
  check(`${vp.name}: all cards pinned at their ledges`, pinned, end.map((c) => `${c.top}/${c.pin}`).join(" "));
  check(`${vp.name}: the top card fits on screen`, end[n - 1].bottom <= H, `bottom ${end[n - 1].bottom} of ${H}, card ${end[n - 1].h}px`);
  check(
    `${vp.name}: covered cards shrink by depth and dim`,
    end.slice(0, -1).every((c, i) => c.scale < 1 && c.dim > 0.4 && (i === 0 || c.scale >= end[i - 1].scale)) && end[n - 1].scale === 1,
    end.map((c) => `${c.scale}/${c.dim}`).join(" "),
  );
  await shot(page, `${vp.name}-stack-end`);

  // Mid-way: card 2 arriving over card 1.
  await go(LT + S * 2 - Math.round(H * 0.5));
  const mid = await stackState(page);
  check(`${vp.name}: mid-way, the covered card is part-way shrunk`, mid[1].scale < 1 && mid[1].scale > 1 - 0.035 * 3 - 0.001, mid.map((c) => c.scale).join(" "));
  await shot(page, `${vp.name}-stack-mid`);
  }

  // After the stack, cards scroll away together; "More work" follows.
  await page.evaluate(() => document.querySelector("#works h3 + p, #works h3").scrollIntoView({ block: "center" }));
  await page.waitForTimeout(900);
  await shot(page, `${vp.name}-more-work`);

  // Phones: nothing overflows sideways.
  if (phone) {
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    check("phone: no sideways overflow", w <= 390, `${w}`);
  }

  // Keyboard: Tab onto a covered card brings it back on top.
  if (!phone) {
    await go(LT + S * (n - 1) - lastPin + 40);
    // Start just before the first card: after the heading's project index
    // where it is shown (large screens), otherwise after the intro paragraph.
    await page.evaluate(() => {
      const index = document.querySelector('nav[aria-labelledby="stack-index-label"] li:last-child a');
      const p = document.querySelector("#works-heading").parentElement.querySelector("p");
      const start = index && index.offsetParent ? index : p;
      if (start === p) p.tabIndex = -1;
      start.focus({ preventScroll: true });
    });
    await page.keyboard.press("Tab");
    await page.waitForTimeout(1800);
    const focus = await page.evaluate(() => {
      const a = document.activeElement;
      const r = a.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 200));
      return { href: a.getAttribute("href"), onTop: a.contains(hit), fv: a.matches(":focus-visible") };
    });
    check(`${vp.name}: Tab onto a covered card scrolls it back on top`, focus.href === "/works/zyrilo" && focus.onTop && focus.fv, JSON.stringify(focus));
  }

  // Spotlight: hovering a project card lights its border.
  if (!phone) {
    await page.evaluate(() => document.querySelector('#works a[href="/works/hike-cinema"]').scrollIntoView({ block: "center" }));
    await page.waitForTimeout(900);
    const box = await page.locator('#works a[href="/works/hike-cinema"]').boundingBox();
    await page.mouse.move(box.x + 40, box.y + box.height * 0.7, { steps: 6 });
    await page.waitForTimeout(700);
    const lit = await page.evaluate(() => {
      const card = document.querySelector('#works a[href="/works/hike-cinema"]').parentElement;
      const spans = [...card.children].filter((c) => c.tagName === "SPAN");
      return spans.map((s) => +(+getComputedStyle(s).opacity).toFixed(2));
    });
    check(`${vp.name}: hovering a project card lights the spotlight and border`, lit.filter((o) => o > 0.05).length >= 2, lit.join(","));
    await shot(page, `${vp.name}-spotlight`);
  }
  await ctx.close();
}

// Reduced motion: cards still pin, nothing scales; the hero doesn't move.
{
  const { ctx, page } = await open("/", { reducedMotion: "reduce" });
  const LT = await listTop(page);
  const S = await step(page);
  await page.evaluate((y) => scrollTo(0, y), LT + S * 4 - 120);
  await page.waitForTimeout(800);
  const st = await stackState(page);
  check("Reduced motion: cards pin but never shrink or dim", st.every((c) => c.scale === 1 && c.dim === 0) && Math.abs(st[0].top - st[0].pin) <= 2, st.map((c) => `${c.top}/${c.scale}`).join(" "));
  await page.evaluate(() => scrollTo(0, 400));
  await page.waitForTimeout(500);
  const t = await page.evaluate(() => getComputedStyle(document.querySelector("[data-hero-content]")).transform);
  check("Reduced motion: hero content stays put", t === "none", t);
  await ctx.close();
}

check("No console errors or page errors", errors.length === 0, errors.slice(0, 5).join(" || "));
await finish();
