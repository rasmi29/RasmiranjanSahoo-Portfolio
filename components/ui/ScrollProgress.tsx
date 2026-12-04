"use client";

import { useRef } from "react";
import { useLazyGsap } from "@/lib/useLazyGsap";

/**
 * A thin bar along the top that fills as you read down the page, fading in
 * once you are past the first 100px. Decorative, so it is left out under
 * reduced motion.
 *
 * Where the browser has scroll-driven animations it is pure CSS
 * (.scroll-progress in globals.css), run by the browser off the main thread,
 * so it costs nothing per frame. Elsewhere it is a ScrollTrigger scrubbed to
 * the page's scroll.
 */
export default function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useLazyGsap(ref, ({ gsap }, bar) => {
    if (CSS.supports("animation-timeline: scroll()")) return;
    // Shown from the bar's own updates: a separate trigger from 100px to the
    // end counted the very bottom as "left" and hid the bar when it was full.
    const show = (self: { scroll(): number }) => {
      bar.style.opacity = self.scroll() > 100 ? "1" : "";
    };
    gsap.fromTo(
      bar,
      { scaleX: 0 },
      { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.4, onUpdate: show, onRefresh: show } },
    );
  });

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="scroll-progress pointer-events-none fixed top-0 right-0 left-0 z-[100] h-[2px] origin-left opacity-0 transition-opacity duration-300"
    >
      <div className="h-full w-full bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500" />
      <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500 opacity-50 blur-sm" />
    </div>
  );
}
