import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

type GsapLib = typeof import("@/lib/gsap");

/**
 * Runs a GSAP setup for a component without putting GSAP in the page bundle.
 *
 * GSAP is imported after hydration (the homepage's above-the-fold sections
 * would otherwise ship it eagerly), and the setup runs once web fonts have
 * loaded, so SplitText measures the real glyphs. It runs only when the
 * visitor allows motion: under prefers-reduced-motion nothing is split,
 * hidden or animated, and the page stays exactly as the HTML renders it.
 *
 * Everything the setup creates (tweens, ScrollTriggers, SplitTexts) is
 * reverted on unmount, or if reduced motion is switched on mid-visit.
 * `setup` may return a cleanup function of its own.
 */
export function useLazyGsap(
  scope: RefObject<HTMLElement | null>,
  setup: (lib: GsapLib, scope: HTMLElement) => void | (() => void),
) {
  const setupRef = useRef(setup);
  useLayoutEffect(() => {
    setupRef.current = setup;
  });

  useEffect(() => {
    const el = scope.current;
    if (!el) return;
    let cancelled = false;
    let revert: (() => void) | undefined;

    Promise.all([import("@/lib/gsap"), document.fonts?.ready]).then(([lib]) => {
      if (cancelled) return;
      const mm = lib.gsap.matchMedia(el);
      mm.add("(prefers-reduced-motion: no-preference)", () => setupRef.current(lib, el));
      revert = () => mm.revert();
    });

    return () => {
      cancelled = true;
      revert?.();
    };
  }, [scope]);
}
