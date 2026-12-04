"use client";

import React, { useRef } from "react";
import { StackCard } from "@/components/work/ProjectCards";
import { useLazyGsap } from "@/lib/useLazyGsap";
import { scrollToTarget } from "@/lib/smoothScroll";
import type { Project } from "@/lib/projects";

/** How far below the previous card each card pins, so the pile shows a ledge. */
const LEDGE = 14;
/** Each card further down the pile ends this much smaller. */
const SHRINK = 0.035;

/** The fixed slot of card `i` from the top of the list, ignoring sticky offsets. */
function flowTop(list: HTMLElement, i: number) {
  const first = list.children[0] as HTMLElement;
  return i * (first.offsetHeight + parseFloat(getComputedStyle(list).rowGap || "0"));
}
const pinTop = (slot: Element) => parseFloat(getComputedStyle(slot).top) || 0;

/** The id of a project's slot in the stack, for links that jump to it. */
export const stackSlotId = (slug: string) => `stack-${slug}`;

/**
 * The scroll position at which card `i` of the stack has just pinned on top.
 * Measured from the list: a stuck card's own box is wherever it is pinned.
 */
export function stackCardScrollTop(list: HTMLElement, i: number) {
  const slot = list.children[i];
  return Math.max(0, list.getBoundingClientRect().top + window.scrollY + flowTop(list, i) - pinTop(slot));
}

/**
 * Project cards that pile up as you scroll, in the style of React Bits'
 * Scroll Stack. That component drives its own scrolling (it writes the
 * scroll position to snap), which would fight Lenis; this one is plain CSS
 * `position: sticky`, so scrolling stays native, plus a scrubbed GSAP
 * timeline per card that shrinks and dims it as the next card covers it.
 *
 * Positions are measured from the list, never from the cards: a stuck card's
 * box is wherever it is pinned, which would throw ScrollTrigger's maths off.
 * As each card slides up into place its screenshot settles from a slight
 * zoom and its text block rises a little behind it, so the card seems to arrive
 * rather than scroll.
 *
 * Under prefers-reduced-motion the cards still pin, without any of this.
 */
export default function ProjectStack({ projects }: { projects: Project[] }) {
  const ref = useRef<HTMLOListElement>(null);

  useLazyGsap(ref, ({ gsap }, list) => {
    const slots = Array.from(list.children) as HTMLElement[];

    // Arrival: from the card entering the screen to it pinning. force3D keeps
    // every scrubbed element on its own GPU layer for good: GSAP's default
    // drops the layer whenever a scrub reaches either end, and Chrome then
    // rebuilds its layer tree on the next frame, which is costly on phones.
    slots.forEach((slot, i) => {
      gsap
        .timeline({
          defaults: { ease: "none", force3D: true },
          scrollTrigger: {
            trigger: list,
            start: () => `top+=${flowTop(list, i)} bottom`,
            end: () => `top+=${flowTop(list, i)} ${pinTop(slot)}px`,
            scrub: true,
            invalidateOnRefresh: true,
          },
        })
        .fromTo(slot.querySelector("[data-stack-zoom]"), { scale: 1.16 }, { scale: 1, duration: 1 }, 0)
        .fromTo(slot.querySelector("[data-stack-text]"), { y: 48 }, { y: 0, duration: 0.8 }, 0.1);
    });

    // Covered: shrink and dim as the next card slides over.
    slots.slice(0, -1).forEach((slot, i) => {
      const next = slots[i + 1];
      gsap
        .timeline({
          defaults: { ease: "none", force3D: true },
          scrollTrigger: {
            trigger: list,
            // From the next card entering the screen to it pinning on top.
            start: () => `top+=${flowTop(list, i + 1)} bottom`,
            end: () => `top+=${flowTop(list, i + 1)} ${pinTop(next)}px`,
            scrub: true,
            invalidateOnRefresh: true,
          },
        })
        .to(slot.querySelector("[data-stack-card]"), { scale: 1 - SHRINK * (slots.length - 1 - i) }, 0)
        .to(slot.querySelector("[data-stack-dim]"), { opacity: 0.6 }, 0);
    });
  });

  // A covered card's link can take keyboard focus while it sits under the
  // pile; scroll back to where that card is on top, so the focus is visible.
  const onFocus = (e: React.FocusEvent<HTMLOListElement>) => {
    const target = e.target as HTMLElement;
    const slot = target.closest("li");
    if (!slot || !target.matches(":focus-visible")) return;
    const list = e.currentTarget;
    scrollToTarget(stackCardScrollTop(list, Array.from(list.children).indexOf(slot)));
  };

  return (
    <ol
      ref={ref}
      data-project-stack=""
      onFocus={onFocus}
      // ::after holds the finished pile on screen a moment: a sticky card can't
      // leave its list, so without it the pile squares up as the last lands.
      className="grid gap-8 [--stack-top:5rem] after:h-24 after:content-[''] md:gap-12 md:[--stack-top:6.5rem]"
    >
      {projects.map((project, i) => (
        <li
          key={project.slug}
          id={stackSlotId(project.slug)}
          className="sticky"
          style={{ top: `calc(var(--stack-top) + ${i * LEDGE}px)` }}
        >
          {/* Short enough to fit under the header with every ledge showing:
              5rem covers four 14px ledges and a margin below. */}
          <div data-stack-card="" className="relative h-[min(600px,calc(100svh-var(--stack-top)-5rem))] origin-top">
            <StackCard project={project} index={i} total={projects.length} />
            <span
              data-stack-dim=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[2rem] bg-black opacity-0"
            />
          </div>
        </li>
      ))}
    </ol>
  );
}
