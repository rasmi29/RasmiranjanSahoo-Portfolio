"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { getLenis, scrollToTarget, setLenis } from "@/lib/smoothScroll";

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
 * working unchanged. It leaves touch scrolling native, and under
 * prefers-reduced-motion it stops easing and jumps instead.
 *
 * Both libraries are loaded after hydration, so they never delay first paint.
 * Until then, and without JS, the CSS fallback in globals.css scrolls natively.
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
export default function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;
    let teardown: (() => void) | undefined;

    if (prefersNativeScroll()) return;

    (async () => {
      const [{ default: Lenis }, { gsap, ScrollTrigger }] = await Promise.all([
        import("lenis"),
        import("@/lib/gsap"),
      ]);
      if (cancelled) return;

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
      gsap.ticker.add(watch);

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
    })();

    return () => {
      cancelled = true;
      teardown?.();
    };
  }, []);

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
