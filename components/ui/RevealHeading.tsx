"use client";

import React, { useRef } from "react";
import { useLazyGsap } from "@/lib/useLazyGsap";
import { enterDelay } from "@/components/ui/TitleLine";

type Line = {
  text: React.ReactNode;
  /** Colour etc. for the line. */
  className?: string;
  /**
   * Styling that must sit on every letter while they move, e.g. a
   * background-clip:text gradient: it can't reach transformed children, so
   * each letter paints its own copy. Also applied to the line itself, which
   * is what shows before and after the reveal.
   */
  glyphClassName?: string;
};

/** Left edge of every non-space character in `el`, in reading order. */
function letterLefts(el: HTMLElement) {
  const lefts: number[] = [];
  const range = document.createRange();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    for (let i = 0; i < node.length; i++) {
      if (/\s/.test(node.data[i])) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      lefts.push(range.getBoundingClientRect().left);
    }
  }
  return lefts;
}

/**
 * A section heading whose letters rise out of a mask, line after line, when
 * it scrolls into view: GSAP SplitText, the engine behind React Bits' Split
 * Text, kept to this component's multi-line API.
 *
 * The HTML is the finished heading, readable without JS and by crawlers. On
 * the client (after hydration and web fonts) each line is split into letters
 * that wait below their line's mask until the heading reaches the viewport;
 * once they've risen, the split is reverted to the plain text. A heading
 * that is already on screen when the page loads is left alone, and nothing
 * moves under prefers-reduced-motion.
 *
 * Each line's mask has bottom padding (cancelled by a negative margin, so
 * layout is unchanged) so descenders like the "g" in "together" aren't cut.
 */
export default function RevealHeading({
  id,
  lines,
  className = "",
  as = "h2",
}: {
  id?: string;
  lines: Line[];
  className?: string;
  as?: "h1" | "h2";
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const Tag = as;

  useLazyGsap(ref, ({ gsap, SplitText }, heading) => {
    if (heading.getBoundingClientRect().top < window.innerHeight) return;

    // While split, the letters are aria-hidden and the heading carries the
    // text as its name, so it isn't read out letter by letter.
    heading.setAttribute("aria-label", heading.textContent?.replace(/\s+/g, " ").trim() ?? "");

    const lines = Array.from(heading.querySelectorAll<HTMLElement>("[data-line]"));
    const kerned = lines.map(letterLefts);
    const splits = lines.map((line) =>
      SplitText.create(line, {
        type: "words,chars",
        tag: "span",
        aria: "hidden",
        // SplitText only makes its pieces inline-block when it uses divs.
        // Spans stay inline, and an inline box ignores transforms, so the
        // letters would never move. Whole words stay unbreakable boxes.
        wordsClass: "inline-block",
        charsClass: `inline-block ${line.dataset.glyph ?? ""}`,
      }),
    );
    // Letters in separate boxes lose their kerning (up to 7px on "Te" at this
    // size), so the text would twitch when the split is undone. Nudge each
    // letter back to where the kerned text puts it. Reads, then writes, so
    // the page lays out once more, not once per letter.
    const loose = splits.map((s) => (s.chars as HTMLElement[]).map((c) => c.getBoundingClientRect()));
    splits.forEach((s, i) => {
      if (kerned[i].length !== s.chars.length) return;
      let shifted = 0;
      (s.chars as HTMLElement[]).forEach((c, j) => {
        // A margin moves everything after it on the same row, so each letter
        // gets only the change from its neighbour; a wrapped row starts afresh.
        if (j > 0 && loose[i][j].top !== loose[i][j - 1].top) shifted = 0;
        const offset = kerned[i][j] - loose[i][j].left;
        c.style.marginLeft = `${offset - shifted}px`;
        shifted = offset;
      });
    });

    const restore = () => {
      splits.forEach((s) => s.revert());
      heading.removeAttribute("aria-label");
    };

    const tl = gsap.timeline({
      scrollTrigger: { trigger: heading, start: "top 88%", once: true },
      onComplete: restore,
    });
    splits.forEach((split, i) => {
      tl.from(
        split.chars,
        { yPercent: 115, rotate: 7, transformOrigin: "0% 100%", duration: 0.9, stagger: 0.022 },
        i * 0.14,
      );
    });

    return restore;
  });

  // The lines are blocks: the space between them keeps the heading's text
  // (and the aria-label above) from running "Engineer.Problem Solver."
  // together. As the page's h1 the heading is on screen from the start, so
  // the split above never runs; the lines rise with the CSS title entrance
  // (.title-line in globals.css) instead.
  return (
    <Tag ref={ref} id={id} className={className}>
      {lines.map((line, i) => (
        <React.Fragment key={i}>
          {i > 0 && " "}
          <span className="-mb-[0.14em] block overflow-hidden pb-[0.14em]">
            <span
              data-line=""
              data-glyph={line.glyphClassName}
              className={`block ${as === "h1" ? "title-line" : ""} ${line.className ?? ""} ${line.glyphClassName ?? ""}`}
              style={as === "h1" ? enterDelay(120 + i * 140) : undefined}
            >
              {line.text}
            </span>
          </span>
        </React.Fragment>
      ))}
    </Tag>
  );
}
