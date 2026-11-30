"use client";

import { useEffect, useId, useRef } from "react";
import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { EDUCATION } from "@/lib/site";
import { DUR, EASE } from "@/lib/motion";

type Education = (typeof EDUCATION)[number];

const LOWEST = Math.min(...EDUCATION.map((e) => e.score));
const HIGHEST = Math.max(...EDUCATION.map((e) => e.score));
const FILL_SECONDS = 1.6;

/**
 * Education as score cards: each percentage fills a ring and counts up when the
 * card scrolls into view. The real number is in the server HTML, and the
 * sr-only line gives screen readers the score without the animation.
 *
 * Laid out by the width of its container, not the viewport, because it sits in
 * a narrow column on the homepage and a wide one on /about: below 36rem each
 * card is a row (ring left, text right); from 36rem the three sit side by side.
 */
export default function EducationScores({ headingLevel = "h3" }: { headingLevel?: "h3" | "h4" }) {
  return (
    <div className="@container">
      <p className="mb-6 flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-neutral-400">
        <span aria-hidden="true" className="h-px w-8 bg-emerald-500/60" />
        {LOWEST}%+ at every stage
      </p>
      <ol className="grid gap-3 @xl:grid-cols-3 @xl:gap-4">
        {EDUCATION.map((e, i) => (
          <ScoreCard key={e.degree} data={e} index={i} headingLevel={headingLevel} />
        ))}
      </ol>
    </div>
  );
}

function ScoreCard({
  data,
  index,
  headingLevel: Heading,
}: {
  data: Education;
  index: number;
  headingLevel: "h3" | "h4";
}) {
  const top = data.score === HIGHEST;

  return (
    <motion.li
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10%" }}
      transition={{ duration: DUR.slow, ease: EASE.out, delay: index * 0.12 }}
      className={`group relative grid grid-cols-[auto_1fr] content-start gap-x-5 overflow-hidden border bg-white/[0.03] p-4 transition-colors duration-500 hover:border-emerald-500/50 @xl:grid-cols-1 @xl:p-5 @3xl:p-6 ${
        top ? "border-emerald-500/30" : "border-white/10"
      }`}
    >
      {/* Soft glow on hover, and the degree as a faint watermark. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full bg-emerald-500/10 opacity-0 blur-3xl transition-opacity duration-700 group-hover:opacity-100"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-2 -bottom-4 select-none text-6xl font-black leading-none tracking-tighter text-white/[0.03] @xl:-bottom-5 @xl:text-7xl"
      >
        {data.short}
      </span>

      <div className="relative col-start-2 row-start-1 flex items-center justify-between gap-2 self-end font-mono text-[10px] uppercase tracking-widest text-neutral-400 @xl:col-start-auto @xl:row-start-auto">
        <span>{data.level}</span>
        {top ? (
          <span className="shrink-0 border border-emerald-500/40 px-1.5 py-0.5 text-emerald-400">Top score</span>
        ) : (
          <span className="shrink-0">{data.period}</span>
        )}
      </div>

      <ScoreRing score={data.score} />

      <div className="relative col-start-2 row-start-2 mt-2 @xl:col-start-auto @xl:row-start-auto @xl:mt-auto">
        <Heading className="text-base font-bold leading-snug text-white @3xl:text-lg">{data.degree}</Heading>
        <p className="mt-1.5 text-sm leading-snug text-neutral-400">{data.school}</p>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
          {data.place}
          {top && <> · {data.period}</>}
        </p>
      </div>
    </motion.li>
  );
}

const R = 44;

function ScoreRing({ score }: { score: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10%" });
  const reduce = useReducedMotion();
  const gradientId = useId();

  // Reset to 0 on mount, before the card is in view, so the count-up never
  // flashes the final number first. Without JS the server's number stays.
  useEffect(() => {
    if (reduce || !numRef.current) return;
    numRef.current.textContent = "0";
  }, [reduce]);

  useEffect(() => {
    if (!inView || !numRef.current) return;
    if (reduce) {
      numRef.current.textContent = String(score);
      return;
    }
    const controls = animate(0, score, {
      duration: FILL_SECONDS,
      ease: EASE.out,
      onUpdate: (v) => {
        if (numRef.current) numRef.current.textContent = String(Math.round(v));
      },
    });
    return () => controls.stop();
  }, [inView, score, reduce]);

  return (
    <div
      ref={ref}
      className="relative col-start-1 row-span-2 row-start-1 h-24 w-24 self-center @xl:col-start-auto @xl:row-span-1 @xl:row-start-auto @xl:mx-auto @xl:my-6 @xl:h-28 @xl:w-28 @3xl:h-32 @3xl:w-32"
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6ee7b7" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
        <motion.circle
          cx="50"
          cy="50"
          r={R}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={inView ? { pathLength: score / 100 } : undefined}
          transition={{ duration: reduce ? 0 : FILL_SECONDS, ease: EASE.out }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span className="flex items-start text-3xl font-bold leading-none text-white @xl:text-4xl @3xl:text-[2.75rem]">
          <span ref={numRef} className="tabular-nums">
            {score}
          </span>
          <span className="mt-0.5 text-base text-emerald-400 @xl:mt-1 @xl:text-lg">%</span>
        </span>
        <span className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.25em] text-neutral-500 @xl:text-[9px]">
          Scored
        </span>
      </div>
      <span className="sr-only">Scored {score}%</span>
    </div>
  );
}
