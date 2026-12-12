import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { onMotionChange, reducedMotion } from "@/lib/motionPreference";
import { enqueueSetup } from "@/lib/setupQueue";

type GsapLib = typeof import("@/lib/gsap");
type Context = ReturnType<GsapLib["gsap"]["context"]>;

/**
 * Runs a GSAP setup for a component without putting GSAP in the page bundle.
 *
 * GSAP is imported after hydration (the homepage's above-the-fold sections
 * would otherwise ship it eagerly), and the setup runs once web fonts have
 * loaded, so SplitText measures the real glyphs. Setups take turns through
 * lib/setupQueue.ts, nearest the viewport first, so they never add up to one
 * long freeze. A setup runs only when the visitor allows motion (the device
 * setting and the site's own switch, lib/motionPreference.ts): otherwise
 * nothing is split, hidden or animated, and the page stays exactly as the
 * HTML renders it.
 *
 * Everything the setup creates (tweens, ScrollTriggers, SplitTexts) is
 * reverted on unmount or when reduced motion is switched on mid-visit, and
 * built again if it is switched back off. `setup` may return a cleanup
 * function of its own.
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
    let lib: GsapLib | undefined;
    let ctx: Context | undefined;
    let dequeue: (() => void) | undefined;

    const stop = () => {
      dequeue?.();
      dequeue = undefined;
      ctx?.revert();
      ctx = undefined;
    };
    const start = () => {
      if (!lib || ctx || dequeue || reducedMotion()) return;
      const { gsap } = lib;
      dequeue = enqueueSetup(el, () => {
        dequeue = undefined;
        ctx = gsap.context(() => setupRef.current(lib!, el), el);
      });
    };
    const offMotion = onMotionChange(() => (reducedMotion() ? stop() : start()));

    Promise.all([import("@/lib/gsap"), document.fonts?.ready]).then(([loaded]) => {
      if (cancelled) return;
      lib = loaded;
      start();
    });

    return () => {
      cancelled = true;
      offMotion();
      stop();
    };
  }, [scope]);
}
