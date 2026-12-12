"use client";

import React, { useRef } from "react";
import { useLazyGsap } from "@/lib/useLazyGsap";

/**
 * Text that lights up word by word as you scroll through it, in the style
 * of React Bits' Scroll Reveal. That component only splits plain strings and
 * wraps them in an <h2>; this one keeps any markup inside (links included,
 * which matter here for SEO) by splitting with GSAP SplitText in place.
 *
 * The words start dim, not hidden, so the text is always readable, and are
 * fully lit by the time the block's bottom is two-thirds up the screen.
 * Without JS, or under prefers-reduced-motion, the text is simply there.
 */
export default function WordReveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLazyGsap(ref, ({ gsap, SplitText }, el) => {
    // Span pieces stay inline (SplitText only makes divs inline-block), so a
    // link's underline still runs unbroken under its words.
    const split = SplitText.create(el, { type: "words", tag: "span", wordsClass: "word-reveal", aria: "none" });
    // Dim first, then scrub up from there. A staggered fromTo on a scrubbed
    // trigger sometimes never wrote its start state, leaving the whole bio
    // lit at the top of the page (and re-rendering at 0 didn't bring it back).
    gsap.set(split.words, { opacity: 0.2 });
    gsap.to(split.words, {
      opacity: 1,
      ease: "none",
      stagger: 0.05,
      scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 65%", scrub: 0.6 },
    });
    return () => split.revert();
  });

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
