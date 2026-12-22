"use client";

import { useRef } from "react";
import CountUp from "@/components/ui/CountUp";
import Eyebrow from "@/components/ui/Eyebrow";
import RevealHeading from "@/components/ui/RevealHeading";
import { useReveal } from "@/lib/useReveal";
import { MONTHS_LONG, fmt, recap, shortIso } from "@/lib/recap";

/** The year in six numbers, each counting up as it arrives. */
export default function BigNumbers() {
  const t = recap.totals;
  const gridRef = useRef<HTMLDListElement>(null);
  useReveal(gridRef, { items: true, y: 36, stagger: 0.07, duration: 0.8 });

  const tiles: { label: string; value: number; suffix?: string; note: string }[] = [
    { label: "Lines of code written", value: Math.round(t.add / 1000), suffix: "K", note: `${fmt(t.add)} added, ${fmt(t.del)} removed` },
    { label: "Days with a commit", value: t.activeDays, note: `${Math.round((100 * t.activeDays) / recap.days)}% of the year’s days` },
    { label: "Files touched", value: t.files, note: `across ${t.repos} repositories` },
    { label: "Longest streak", value: t.streak.days, suffix: " days", note: `${shortIso(t.streak.from)} – ${shortIso(t.streak.to)}, without a day off` },
    { label: "Busiest day", value: t.busiestDay.commits, suffix: " commits", note: `on ${shortIso(t.busiestDay.date)}` },
    { label: "Busiest month", value: t.busiestMonth.commits, suffix: " commits", note: `in ${MONTHS_LONG[t.busiestMonth.month]}` },
  ];

  return (
    <section id="recap-numbers" aria-labelledby="numbers-heading" className="relative mx-auto max-w-7xl scroll-mt-40 px-6 py-24 md:py-36">
      <Eyebrow>01 / THE YEAR IN NUMBERS</Eyebrow>
      <RevealHeading
        id="numbers-heading"
        className="max-w-4xl text-5xl font-bold tracking-tighter md:text-7xl"
        lines={[{ text: "Shipped, nearly" }, { text: "every working day.", className: "text-neutral-500" }]}
      />
      <dl ref={gridRef} className="mt-14 grid grid-cols-1 gap-px overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map((x) => (
          <div key={x.label} className="group relative bg-neutral-950 p-7 transition-colors duration-500 hover:bg-neutral-900/80 md:p-9">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-gradient-to-r from-emerald-400 to-transparent transition-transform duration-700 group-hover:scale-x-100" />
            <dt className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">{x.label}</dt>
            <dd className="mt-4 text-5xl font-bold tracking-tighter text-white md:text-6xl">
              <CountUp value={x.value} suffix={x.suffix} grouped />
            </dd>
            <dd className="mt-3 text-sm font-light text-neutral-400">{x.note}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
