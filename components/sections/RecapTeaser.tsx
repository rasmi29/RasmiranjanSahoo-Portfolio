"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import CountUp from "@/components/ui/CountUp";
import Eyebrow from "@/components/ui/Eyebrow";
import GrainOverlay from "@/components/ui/GrainOverlay";
import RevealHeading from "@/components/ui/RevealHeading";
import { useEntrance } from "@/components/recap/useEntrance";
import { HEAT, dayTotals, fmt, recap, shortDate, shortIso } from "@/lib/recap";

const level = (n: number) => (n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 10 ? 3 : n <= 20 ? 4 : 5);

/**
 * The homepage's door to /recap: the year as one strip of days (each bar a
 * day, its height that day's commits), four numbers, and the button. Run a
 * pointer along the strip to read any day.
 */
export default function RecapTeaser() {
  const t = recap.totals;
  const stripRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...dayTotals);

  useEntrance(stripRef, ({ gsap }, el) => {
    const bars = el.querySelectorAll<HTMLElement>("[data-day]");
    gsap.set(bars, { scaleY: 0, transformOrigin: "50% 100%" });
    return () => gsap.to(bars, { scaleY: 1, duration: 0.7, stagger: 0.004, ease: "site.out" });
  });

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHover(Math.max(0, Math.min(recap.days - 1, Math.floor(((e.clientX - r.left) / r.width) * recap.days))));
  };

  const stats = [
    { label: "Commits", value: t.commits },
    { label: "Products", value: t.projects },
    { label: "Active days", value: t.activeDays },
    { label: "Lines written", value: Math.round(t.add / 1000), suffix: "K" },
  ];

  return (
    <section id="recap" aria-labelledby="recap-teaser-heading" className="relative overflow-hidden bg-black py-20 text-white md:py-32">
      <GrainOverlay opacity="opacity-[0.12]" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[640px] w-[1100px] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgba(16,185,129,0.09),transparent)]" />

      <div className="relative z-10 mx-auto max-w-7xl px-6">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Eyebrow>2026 / RECAP</Eyebrow>
            <RevealHeading
              id="recap-teaser-heading"
              className="text-5xl font-bold tracking-tighter md:text-7xl"
              lines={[{ text: "My year," }, { text: "in commits.", className: "text-neutral-500" }]}
            />
            <p className="mt-6 max-w-xl text-lg font-light leading-relaxed text-neutral-300">
              Everything I built at Gravitones in 2026, counted from git: every day, every product, every hour of the clock, and the work after hours.
            </p>
          </div>
          <Link
            href="/recap"
            className="group relative inline-flex shrink-0 items-center gap-4 overflow-hidden rounded-full border border-emerald-400/40 bg-emerald-400/10 py-4 pl-8 pr-4 text-sm font-bold uppercase tracking-[0.2em] text-white transition-colors hover:border-emerald-300 hover:bg-emerald-400/20"
          >
            <span aria-hidden="true" className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-emerald-300/25 to-transparent transition-transform duration-1000 group-hover:translate-x-full" />
            Open the 2026 recap
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-400 text-black transition-transform duration-500 group-hover:rotate-[-45deg]">
              <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </span>
          </Link>
        </div>

        <div className="mt-14">
          <div className="mb-3 flex h-5 items-center justify-between font-mono text-[11px] text-neutral-500" aria-hidden="true">
            <span>{hover === null ? "1 Jan" : `${shortDate(hover)} · ${fmt(dayTotals[hover])} commits`}</span>
            <span>{hover === null ? "21 Dec" : ""}</span>
          </div>
          <div
            ref={stripRef}
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
            className="flex h-28 items-end gap-px md:h-36"
            role="img"
            aria-label={`Commits per day in 2026: ${fmt(t.commits)} in all, busiest ${fmt(t.busiestDay.commits)} on ${shortIso(t.busiestDay.date)}.`}
          >
            {dayTotals.map((n, d) => (
              <span
                key={d}
                data-day
                className="block flex-1 rounded-t-[1px] transition-opacity duration-200"
                style={{
                  height: `${n ? Math.max(4, (n / max) * 100) : 1.5}%`,
                  background: HEAT[Math.max(1, level(n))],
                  opacity: hover === null || hover === d ? 1 : 0.45,
                }}
              />
            ))}
          </div>
        </div>

        <dl className="mt-10 grid grid-cols-2 gap-6 border-t border-white/10 pt-8 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">{s.label}</dt>
              <dd className="mt-2 text-4xl font-bold tracking-tighter md:text-5xl">
                <CountUp value={s.value} suffix={s.suffix} grouped />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
