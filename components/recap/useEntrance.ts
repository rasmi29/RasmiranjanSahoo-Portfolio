import type { RefObject } from "react";
import { useLazyGsap } from "@/lib/useLazyGsap";

type GsapLib = typeof import("@/lib/gsap");

/**
 * A chart's entrance, played once when it scrolls into view.
 *
 * `build` puts the chart in its starting state (gsap.set) and returns the
 * function that plays it in (gsap.to). The server HTML is the finished chart:
 * nothing is hidden without JavaScript, under reduced motion (useLazyGsap
 * runs nothing then), or when the chart is already on screen as the page
 * sets up, so a chart someone is reading never blinks out.
 *
 * gsap.set + gsap.to rather than fromTo: a staggered fromTo now and then
 * never wrote its start state on this site (see About's bio).
 */
export function useEntrance(ref: RefObject<HTMLElement | null>, build: (lib: GsapLib, el: HTMLElement) => (() => void) | void, threshold = 0.85) {
  useLazyGsap(ref, (lib, el) => {
    if (el.getBoundingClientRect().top < window.innerHeight * threshold) return;
    const play = build(lib, el);
    if (!play) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        play();
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  });
}
