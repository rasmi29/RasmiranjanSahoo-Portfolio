"use client";

import Link from "next/link";
import { useRef } from "react";
import Eyebrow from "@/components/ui/Eyebrow";
import RevealHeading from "@/components/ui/RevealHeading";
import { useTip } from "@/components/recap/RecapContext";
import { useEntrance } from "@/components/recap/useEntrance";
import { compact, fmt, recap } from "@/lib/recap";

const METRICS = [
  { key: "commits", label: "Commits" },
  { key: "lines", label: "Lines changed" },
  { key: "days", label: "Active days" },
] as const;

/** Quarter against quarter, with the change from the one before. */
export default function QuarterClimb() {
  const tip = useTip();
  const ref = useRef<HTMLDivElement>(null);
  const q = recap.quarters;

  useEntrance(ref, ({ gsap }, el) => {
    const cols = el.querySelectorAll<HTMLElement>("[data-q]");
    gsap.set(cols, { scaleY: 0, transformOrigin: "50% 100%" });
    return () =>
      gsap.to(cols, {
        scaleY: 1,
        duration: 1,
        stagger: 0.08,
        ease: "site.out",
      });
  });

  return (
    <section aria-labelledby="quarter-heading" className="mx-auto max-w-7xl px-6 py-24 md:py-36">
      <Eyebrow>10 / QUARTER BY QUARTER</Eyebrow>
      <RevealHeading
        id="quarter-heading"
        className="text-5xl font-bold tracking-tighter md:text-7xl"
        lines={[{ text: "It got" }, { text: "bigger.", className: "text-neutral-500" }]}
      />
      <p className="mt-6 max-w-xl text-neutral-400">
        Q4 had {fmt(q[3].commits)} commits, {Math.round((q[3].commits / q[0].commits) * 10) / 10}× the first quarter. The fourth quarter ends on 21 December.
      </p>

      <div ref={ref} className="mt-14 grid gap-6 md:grid-cols-3">
        {METRICS.map(({ key, label }) => {
          const vals = q.map((x) => x[key]);
          const max = Math.max(...vals);
          return (
            <div key={key} className="rounded-[1.75rem] border border-white/10 bg-neutral-950/70 p-6 md:p-8">
              <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">{label}</h3>
              <div className="mt-8 flex h-56 justify-between gap-3">
                {vals.map((v, i) => {
                  const change = i ? Math.round(((v - vals[i - 1]) / vals[i - 1]) * 100) : null;
                  return (
                    <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center gap-2">
                      <div className="flex w-full flex-1 flex-col items-center justify-end gap-2">
                        <span className="text-sm font-semibold tabular-nums text-white">{key === "lines" ? compact(v) : fmt(v)}</span>
                        <span
                          data-q
                          className="recap-bar block w-full max-w-[34px] rounded-t-[5px] outline-none"
                          style={{
                            height: `${(v / max) * 78}%`,
                            background: i === 3 ? "#34d399" : "#2f3a36",
                          }}
                          {...tip(`Q${i + 1} 2026`, () => [{ value: fmt(v), label: label.toLowerCase() }])}
                        />
                      </div>
                      <span className="font-mono text-[11px] text-neutral-500">Q{i + 1}</span>
                      <span
                        className={`whitespace-nowrap font-mono text-[11px] ${change === null ? "text-transparent" : change >= 0 ? "text-emerald-400" : "text-neutral-500"}`}
                      >
                        {change === null ? "–" : `${change >= 0 ? "▲ +" : "▼ "}${change}%`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** The closing screen: what this adds up to, and where to go next. */
export function RecapOutro() {
  const t = recap.totals;
  return (
    <section aria-labelledby="outro-heading" className="relative overflow-clip px-6 py-32 text-center md:py-48">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(45%_50%_at_50%_50%,rgba(16,185,129,0.12),transparent_70%)]" />
      <div className="relative mx-auto max-w-4xl">
        <RevealHeading
          id="outro-heading"
          className="text-5xl font-bold tracking-tighter md:text-8xl"
          lines={[{ text: "That was 2026." }, { text: "On to the next.", className: "text-neutral-500" }]}
        />
        <p className="mx-auto mt-8 max-w-2xl text-lg font-light text-neutral-300">
          {fmt(t.commits)} commits across {t.projects} products: websites, mobile apps and the backends behind them. If you want someone who ships like this on your team,
          let&apos;s talk.
        </p>
        <div className="mt-12 flex flex-wrap justify-center gap-4">
          <Link
            href="/works"
            className="inline-flex items-center justify-center border border-white/20 px-10 py-5 text-xs font-bold uppercase tracking-[0.25em] text-white transition-colors hover:border-white"
          >
            See the case studies
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center bg-white px-10 py-5 text-xs font-bold uppercase tracking-[0.25em] text-black transition-colors hover:bg-emerald-400"
          >
            Get in touch
          </Link>
        </div>
        <p className="mx-auto mt-16 max-w-2xl text-xs leading-relaxed text-neutral-600">
          How this was counted: my own non-merge commits from 1 January to 21 December 2026, across all branches, with copies removed. Line counts leave out lockfiles,
          build output, generated code, copied-in libraries and images, and {t.flagged} commits that only reformatted, scaffolded or moved code. Times are Indian time, as each commit recorded it.
          Office hours are 10:00 to 19:00, Monday to Saturday; holidays are Sundays and the 1st, 3rd and 5th Saturdays (public holidays aren&apos;t counted).
          Extra time is an estimate: commits less than two hours apart count as one sitting that began 30 minutes before its first commit, and only the
          part of a sitting outside office hours, or on a holiday, counts.
        </p>
      </div>
    </section>
  );
}
