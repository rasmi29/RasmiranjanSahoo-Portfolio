"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { getLenis, scrollToTarget, setLenis } from "@/lib/smoothScroll";
import { onMotionChange, reducedMotion } from "@/lib/motionPreference";
import { whenSetupsSettled } from "@/lib/setupQueue";

/** Same-page links to an element on the page, e.g. the hero's "#works". */
function anchorTarget(e: MouseEvent): HTMLElement | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const link = (e.target as Element | null)?.closest?.("a[href]");
  if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download")) return null;
  if (link.target && link.target !== "_self") return null;
  const url = new URL(link.href, window.location.href);
  const here = window.location;
  if (!url.hash || url.origin !== here.origin || url.pathname !== here.pathname || url.search !== here.search) return null;
  return document.getElementById(decodeURIComponent(url.hash.slice(1)));
}

/**
 * Smooth scrolling for the whole site: Lenis eases the wheel, driven by
 * GSAP's ticker so that it and every ScrollTrigger animation advance on the
 * same frame.
 *
 * Lenis moves the page's real scroll position, so native scroll listeners
 * (framer-motion's useScroll, IntersectionObserver, position: sticky) keep
 * working unchanged. It leaves touch scrolling native, and with reduced
 * motion (the device setting or the site's switch) it doesn't run at all.
 *
 * It starts only once the page has settled: the animation setups have run
 * (lib/setupQueue.ts), the browser has had an idle moment and the visitor
 * isn't mid-scroll. Until then, and without JS, the page scrolls natively,
 * which the browser does off the main thread, so a first scroll while the
 * page is still busy setting up doesn't stutter.
 *
 * Low-end devices keep the browser's own scrolling. Lenis moves the page from
 * the main thread, so on a slow device every busy frame becomes a stutter in
 * the scroll itself, while native scrolling runs off the main thread and
 * stays smooth even when the animations can't keep up. Devices that report
 * four cores or fewer, 4 GB of memory or less, or Data Saver never start it;
 * any other device that turns out too slow (the median frame while smooth
 * scrolling over 26ms) switches it off for the rest of the visit.
 */
const NATIVE_KEY = "native-scroll";
function prefersNativeScroll() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  try {
    if (sessionStorage.getItem(NATIVE_KEY) === "1") return true;
  } catch {}
  return (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4 || nav.connection?.saveData === true;
}
/** Resolves when the browser is idle (or after a while regardless). */
function idle() {
  return new Promise<void>((resolve) => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(() => resolve(), { timeout: 1500 });
    else setTimeout(resolve, 200);
  });
}

/** Resolves once the page hasn't scrolled for `ms`, so Lenis never takes over mid-gesture. */
function scrollQuiet(ms = 300) {
  return new Promise<void>((resolve) => {
    const done = () => {
      window.removeEventListener("scroll", wait);
      window.removeEventListener("wheel", wait);
      resolve();
    };
    let timer = setTimeout(done, ms);
    function wait() {
      clearTimeout(timer);
      timer = setTimeout(done, ms);
    }
    window.addEventListener("scroll", wait, { passive: true });
    window.addEventListener("wheel", wait, { passive: true });
  });
}

export default function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    let alive = true;
    let starting = false;
    let teardown: (() => void) | undefined;
    const unwanted = () => prefersNativeScroll() || reducedMotion();

    const stop = () => {
      teardown?.();
      teardown = undefined;
    };

    const begin = async () => {
      const [{ default: Lenis }, { gsap, ScrollTrigger }] = await Promise.all([
        import("lenis"),
        import("@/lib/gsap"),
      ]);
      await whenSetupsSettled();
      await idle();
      await scrollQuiet();
      if (!alive || teardown || unwanted()) return;

      const lenis = new Lenis({ autoRaf: false, stopInertiaOnNavigate: true });
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      setLenis(lenis, { duration: 1.2, easing: gsap.parseEase("site.inOut") });

      // Too slow for smooth scrolling? Measure the first 60 frames of it.
      const frames: number[] = [];
      const watch = (_time: number, deltaTime: number) => {
        if (!lenis.isScrolling) return;
        frames.push(deltaTime);
        if (frames.length < 60) return;
        gsap.ticker.remove(watch);
        const median = [...frames].sort((a, b) => a - b)[30];
        if (median <= 26) return;
        try {
          sessionStorage.setItem(NATIVE_KEY, "1");
        } catch {}
        teardown?.();
        teardown = undefined;
      };
      // Not in an automated browser (the site checks in tests/site): its frame
      // times say nothing about a visitor's device, and the checks need to know
      // which kind of scrolling they are testing.
      if (!navigator.webdriver) gsap.ticker.add(watch);

      /* Lenis's own `anchors` option doesn't cancel the browser's jump, so
         the page would snap to the section and then animate back to it.
         Handled here instead; the URL still gets the #hash, as before. */
      const onClick = (e: MouseEvent) => {
        const target = anchorTarget(e);
        if (!target) return;
        e.preventDefault();
        scrollToTarget(target);
        const hash = `#${target.id}`;
        if (window.location.hash !== hash) window.history.pushState(null, "", hash);
      };
      document.addEventListener("click", onClick);

      teardown = () => {
        document.removeEventListener("click", onClick);
        gsap.ticker.remove(watch);
        gsap.ticker.remove(tick);
        gsap.ticker.lagSmoothing(500, 33);
        setLenis(null);
        lenis.destroy();
      };
    };

    const start = async () => {
      if (starting || teardown || unwanted()) return;
      starting = true;
      try {
        await begin();
      } finally {
        starting = false;
      }
    };

    start();
    const offMotion = onMotionChange(() => (reducedMotion() ? stop() : start()));
    return () => {
      alive = false;
      offMotion();
      stop();
    };
  }, []);

  // Back and Forward return you to your place on the page; links start the
  // new page at its top (below).
  const popped = useRef(false);
  useEffect(() => {
    const onPop = () => {
      popped.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // A link (or the quick menu) to another page: start it at the top. Next.js
  // means to, but it skips the scroll when the new page's top already looks
  // visible, and a page whose first element is a fixed overlay (the grain)
  // always does, so the new page opened as far down as the old one had been
  // scrolled. A layout effect, so it lands in the same commit as the page:
  // before the first paint, and before a view transition measures the
  // page's cover for its morph.
  const firstLayout = useRef(true);
  useLayoutEffect(() => {
    if (firstLayout.current) {
      firstLayout.current = false;
      return;
    }
    const fromHistory = popped.current;
    popped.current = false;
    if (fromHistory || window.location.hash) return;
    getLenis()?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  // A new page: measure its height and recalculate scroll-linked animations
  // (with native scrolling too, so not only when Lenis is running).
  const firstPath = useRef(true);
  useEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }
    getLenis()?.resize();
    import("@/lib/gsap").then(({ ScrollTrigger }) => ScrollTrigger.refresh());
  }, [pathname]);

  return null;
}
