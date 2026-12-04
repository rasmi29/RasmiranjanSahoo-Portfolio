/**
 * One motion vocabulary for the whole site.
 *
 * Before this existed, durations ranged over 0.3/0.35/0.5/0.7/0.8/1/1.2/3s
 * with five different easings, which is what made the animation read as
 * "assembled" rather than "designed". Import from here instead of writing
 * durations and curves inline. The GSAP side registers the same curves as
 * "site.out" and "site.inOut" (lib/gsap.ts); scroll-in entrances are
 * useReveal / <Reveal>.
 */

export const EASE = {
  /** Default. Fast start, long settle — the "expensive" feel. */
  out: [0.16, 1, 0.3, 1],
  /** For things that leave and return, e.g. the header. */
  inOut: [0.76, 0, 0.24, 1],
} as const;

export const DUR = {
  fast: 0.2,
  base: 0.4,
  slow: 0.7,
  hero: 1.1,
} as const;
