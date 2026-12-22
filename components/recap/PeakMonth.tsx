"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";
import { useRecap, useTip } from "@/components/recap/RecapContext";
import { useEntrance } from "@/components/recap/useEntrance";
import { MONTHS_LONG, PROJECT_COLORS, dateOf, dayOf, dayTotals, fmt, recap, shortDate } from "@/lib/recap";

const ScrollVelocity = dynamic(() => import("@/components/bits/ScrollVelocity"));

/**
 * The peak month, full bleed: its name running across the screen (React Bits'
 * Scroll Velocity, faster as you scroll) over its days, stacked by product.
 */
export default function PeakMonth() {
  const { dim } = useRecap();
  const tip = useTip();
  const ref = useRef<HTMLElement>(null);
  const t = recap.totals;
  const m = t.busiestMonth.month;
  const start = dayOf(`2026-${String(m + 1).padStart(2, "0")}-01`);
  const days = Array.from({ length: 31 }, (_, k) => start + k).filter((d) => d < recap.days && dateOf(d).getUTCMonth() === m);
  const max = Math.max(...days.map((d) => dayTotals[d]));
  const month = MONTHS_LONG[m].toUpperCase();

  useEntrance(ref, ({ gsap }, el) => {
    const cols = el.querySelectorAll<HTMLElement>("[data-col]");
    gsap.set(cols, { scaleY: 0, transformOrigin: "50% 100%" });
    return () => gsap.to(cols, { scaleY: 1, duration: 0.9, stagger: 0.025, ease: "site.out" });
  });

  return (
    <section ref={ref} aria-labelledby="peak-heading" className="relative overflow-clip border-y border-white/5 bg-neutral-950 py-24 md:py-32">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_100%,rgba(16,185,129,0.12),transparent_70%)]" />
      <div aria-hidden="true" className="relative">
        <ScrollVelocity
          texts={[
            <span key="a" className="px-6">{month} · {fmt(t.busiestMonth.commits)} COMMITS ·</span>,
            <span key="b" className="px-6 text-neutral-700">{t.streak.days}-DAY STREAK · {fmt(t.busiestDay.commits)} IN ONE DAY ·</span>,
          ]}
          velocity={36}
          numCopies={4}
          skewWithVelocity={6}
          fadeEdges
          rowClassName="space-y-2"
          scrollerClassName="text-5xl font-bold leading-none tracking-tighter md:text-8xl"
        />
      </div>

      <div className="relative mx-auto mt-16 max-w-7xl px-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-3 font-mono text-sm text-emerald-400">08 / THE PEAK</p>
            <h2 id="peak-heading" className="text-4xl font-bold tracking-tighter md:text-6xl">
              {MONTHS_LONG[m]}: {fmt(t.busiestMonth.commits)} commits.
            </h2>
          </div>
          <p className="max-w-md text-neutral-400">
            A {t.streak.days}-day streak from {shortDate(dayOf(t.streak.from))} to {shortDate(dayOf(t.streak.to))}, and the busiest day of the year on{" "}
            {shortDate(dayOf(t.busiestDay.date))} with {fmt(t.busiestDay.commits)} commits.
          </p>
        </div>

        <div className="mt-12 flex h-56 items-end gap-[3px] md:h-72 md:gap-1.5" role="img" aria-label={`Commits per day in ${MONTHS_LONG[m]}, stacked by product`}>
          {days.map((d) => {
            const row = recap.daily[d];
            const tot = dayTotals[d];
            return (
              <div
                key={d}
                data-col
                className="recap-bar flex h-full flex-1 flex-col-reverse outline-none"
                {...tip(shortDate(d), () => [
                  { value: fmt(tot), label: "commits" },
                  ...row.map((v, p) => ({ v, p })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).map((x) => ({ color: PROJECT_COLORS[x.p], value: fmt(x.v), label: recap.projects[x.p].name })),
                ])}
              >
                {tot === 0 ? (
                  <span className="block h-[2px] rounded-sm bg-neutral-800" />
                ) : (
                  row.map((v, p) =>
                    v ? (
                      <span
                        key={p}
                        className="block w-full border-t-2 border-neutral-950 transition-opacity duration-500 first:border-t-0 last:rounded-t-[3px]"
                        style={{ height: `${(v / max) * 100}%`, background: PROJECT_COLORS[p], opacity: dim(p) ? 0.15 : 1 }}
                      />
                    ) : null,
                  )
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex justify-between font-mono text-[11px] text-neutral-600">
          <span>1</span>
          <span>{days.length}</span>
        </div>
      </div>
    </section>
  );
}
