"use client";

import { useEffect } from "react";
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
 */
export default function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;
    let teardown: (() => void) | undefined;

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

  // A new page: measure its height and recalculate scroll-linked animations.
  useEffect(() => {
    const lenis = getLenis();
    if (!lenis) return;
    lenis.resize();
    import("@/lib/gsap").then(({ ScrollTrigger }) => ScrollTrigger.refresh());
  }, [pathname]);

  return null;
}
