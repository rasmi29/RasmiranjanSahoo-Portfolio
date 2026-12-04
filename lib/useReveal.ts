import type { RefObject } from "react";
import { useLazyGsap } from "@/lib/useLazyGsap";
import { DUR } from "@/lib/motion";

export interface RevealOptions {
  /**
   * What enters. Leave out for the element itself; `true` for its direct
   * children; a selector for matching descendants. Items that come into view
   * together enter one after another, so a grid row staggers on its own.
   */
  items?: true | string;
  /** Seconds between items entering together. */
  stagger?: number;
  /** How far each item rises, in px. */
  y?: number;
  /** Scale each item grows from, for a pop; 1 for none. */
  scale?: number;
  /** A GSAP ease; the site's "site.out" by default. */
  ease?: string;
  duration?: number;
  /** Seconds to wait once in view, e.g. to offset cards across a row. */
  delay?: number;
}

/**
 * The site's "fade up as it scrolls in" entrance, on GSAP. It replaces
 * framer-motion's whileInView (the old fadeUp / stagger presets), which
 * rendered opacity:0 into the server HTML: that content stayed invisible
 * until JavaScript ran and the element scrolled into view.
 *
 * Here the HTML is the finished page. Nothing is hidden unless GSAP has
 * loaded and the visitor allows motion (useLazyGsap), and anything already on
 * screen or above it when GSAP sets up is left alone, so nothing visible
 * blinks out and back in. Entry is watched with an IntersectionObserver
 * rather than ScrollTrigger: the homepage's code-split sections change the
 * page height as they load, and an observer has no positions to go stale.
 */
export function useReveal(ref: RefObject<HTMLElement | null>, { items, stagger = 0.08, y = 24, scale = 1, ease, duration = DUR.slow, delay = 0 }: RevealOptions = {}) {
  useLazyGsap(ref, ({ gsap }, el) => {
    const targets = (items === undefined ? [el] : Array.from(items === true ? el.children : el.querySelectorAll(items))) as HTMLElement[];
    const below = targets.filter((t) => t.getBoundingClientRect().top >= window.innerHeight);
    if (!below.length) return;

    gsap.set(below, { opacity: 0, y, scale });
    const observer = new IntersectionObserver(
      (entries) => {
        const entering = entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement);
        if (!entering.length) return;
        entering.forEach((t) => observer.unobserve(t));
        gsap.to(entering, { opacity: 1, y: 0, scale: 1, duration, stagger, delay, overwrite: true, ...(ease && { ease }) });
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    below.forEach((t) => observer.observe(t));
    return () => observer.disconnect();
  });
}
