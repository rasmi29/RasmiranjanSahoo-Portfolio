"use client";

import { useEffect, useRef } from "react";
import { reducedMotion } from "@/lib/motionPreference";
import { onIntroDone } from "@/lib/intro";

/** Fast start, long settle; close to "site.out" in lib/motion.ts. */
const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);

/** Visible right now? Hidden behind the intro, off screen, or still fading in counts as no. */
function onScreen(el: HTMLElement) {
  if (document.documentElement.dataset.intro === "play") return false;
  const r = el.getBoundingClientRect();
  if (r.bottom <= 0 || r.top >= window.innerHeight) return false;
  const fading = el.closest<HTMLElement>(".hero-in");
  return !fading || Number(getComputedStyle(fading).opacity) > 0.5;
}

/**
 * A number that counts up from zero the first time it comes into view.
 *
 * The HTML always holds the real value, so crawlers, answer engines and
 * no-JS visitors read "24", never "0" (React Bits' Count Up and the old
 * About counter both rendered the starting value). The count only plays if
 * the number isn't already visible when the page hydrates, so it never
 * flips a number someone is reading back to zero; a number that is visible
 * just stays put. Nothing moves under prefers-reduced-motion.
 *
 * Keep it below the fold. Chrome measures Largest Contentful Paint until the
 * first scroll, and text that changes after the hero has faded in counts as
 * a new paint: a count-up in the hero moved the first-visit LCP from 2.4s to
 * 12s on Lighthouse's phone, after the intro and the whole count.
 *
 * `grouped` writes thousands with commas (5,100), during the count too.
 */
export default function CountUp({
  value,
  suffix = "",
  duration = 1.6,
  className = "",
  grouped = false,
}: {
  value: number;
  suffix?: string;
  duration?: number;
  className?: string;
  grouped?: boolean;
}) {
  const num = (n: number) => (grouped ? n.toLocaleString("en-US") : String(n));
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const text = el?.firstChild;
    if (!el || !(text instanceof Text) || value === 0) return;
    if (reducedMotion() || onScreen(el)) return;

    // Edit React's own text node rather than replacing it (textContent would):
    // Chrome counts every new text node as a fresh paint, which pushed the
    // page's Largest Contentful Paint to the end of the hero count, and React
    // would lose track of its node.
    const show = (n: number) => (text.data = `${num(n)}${suffix}`);
    show(0);

    let frame = 0;
    let stopWaiting = () => {};
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        // In the hero, wait for the intro curtain to lift.
        stopWaiting = onIntroDone(() => {
          const t0 = performance.now();
          const tick = (now: number) => {
            const t = Math.min(1, (now - t0) / (duration * 1000));
            show(Math.round(easeOut(t) * value));
            if (t < 1) frame = requestAnimationFrame(tick);
          };
          frame = requestAnimationFrame(tick);
        });
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      stopWaiting();
      cancelAnimationFrame(frame);
      show(value);
    };
    // num only changes with grouped.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, suffix, duration, grouped]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {`${num(value)}${suffix}`}
    </span>
  );
}
