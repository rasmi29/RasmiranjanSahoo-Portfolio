import type Lenis from "lenis";
import { reducedMotion } from "@/lib/motionPreference";

/**
 * The one place the rest of the site talks to smooth scrolling.
 *
 * components/SmoothScroll.tsx creates the Lenis instance and registers it
 * here. Everything else (header links, back-to-top, overlays that lock the
 * page) calls these helpers, which fall back to native scrolling when Lenis
 * isn't running yet or at all.
 */

type ScrollDefaults = { duration?: number; easing?: (t: number) => number };

let lenis: Lenis | null = null;
let defaults: ScrollDefaults = {};

export function setLenis(instance: Lenis | null, scrollDefaults: ScrollDefaults = {}) {
  lenis = instance;
  defaults = scrollDefaults;
}

export const getLenis = () => lenis;

/** Smooth-scroll to an element or a y position (instant under reduced motion). */
export function scrollToTarget(target: HTMLElement | number) {
  if (lenis) {
    // Drop any glide still in progress and start from where the page really
    // is: an element target is measured from Lenis's own position, which lags
    // if something scrolled the page natively mid-glide (e.g. focus moving).
    lenis.reset();
    lenis.scrollTo(target, defaults);
    return;
  }
  const reduce = reducedMotion();
  const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
  if (typeof target === "number") window.scrollTo({ top: target, behavior });
  else target.scrollIntoView({ behavior, block: "start" });
}

/*
 * Scroll lock that keeps your place. Setting body{overflow:hidden} directly
 * made iOS Safari jump to the top on unlock, so the body is pinned instead.
 * Counted, because one overlay can open from inside another (the mobile menu
 * opens the résumé) and the page must stay locked until the last one closes.
 */
let locks = 0;
let lockedAt = 0;

export function lockScroll() {
  if (locks++ > 0) return;
  lockedAt = window.scrollY;
  const { style } = document.body;
  style.position = "fixed";
  style.top = `-${lockedAt}px`;
  style.width = "100%";
  lenis?.stop();
}

export function unlockScroll() {
  if (locks === 0 || --locks > 0) return;
  const { style } = document.body;
  style.position = "";
  style.top = "";
  style.width = "";
  lenis?.start();
  window.scrollTo(0, lockedAt);
  // While the body was pinned the page measured one screen tall; re-measure
  // before the next wheel tick, or Lenis would clamp it to the top.
  lenis?.resize();
}
