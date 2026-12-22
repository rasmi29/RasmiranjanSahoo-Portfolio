"use client";

import { useMemo, useRef } from "react";
import Eyebrow from "@/components/ui/Eyebrow";
import RevealHeading from "@/components/ui/RevealHeading";
import { useRecap, useTip } from "@/components/recap/RecapContext";
import { useEntrance } from "@/components/recap/useEntrance";
import { HEAT, MONTHS, PROJECT_COLORS, dayTotals, fmt, recap, shortDate, weekdayOf, dayOf, WEEKDAYS } from "@/lib/recap";

const CELL = 13;
const GAP = 3;
const STEP = CELL + GAP;
const LEFT = 30;
const TOP = 22;

const level = (n: number) => (n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 10 ? 3 : n <= 20 ? 4 : 5);

/**
 * Every day of the year as a square, GitHub style, filling in week by week
 * as it scrolls into view. With a product in focus, only its commits light
 * up, in its colour.
 */
export default function YearCalendar() {
  const { focus, dim } = useRecap();
  const tip = useTip();
  const svgRef = useRef<SVGSVGElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const first = weekdayOf(0);
  const weeks = Math.ceil((recap.days + first) / 7);
  const W = LEFT + weeks * STEP;
  const H = TOP + 7 * STEP + 4;
  const busiest = dayOf(recap.totals.busiestDay.date);

  const months = useMemo(() => {
    const out: { x: number; label: string }[] = [];
    for (let m = 0; m < 12; m++) {
      const d = dayOf(`2026-${String(m + 1).padStart(2, "0")}-01`);
      if (d >= recap.days) break;
      out.push({ x: LEFT + Math.floor((d + first) / 7) * STEP, label: MONTHS[m] });
    }
    return out;
  }, [first]);

  useEntrance(boxRef, ({ gsap }, el) => {
    const cols = Array.from(el.querySelectorAll<SVGGElement>("[data-week]"));
    const ring = el.querySelector<SVGRectElement>("[data-ring]");
    gsap.set(cols, { opacity: 0, y: 10 });
    if (ring) gsap.set(ring, { opacity: 0, scale: 2.4, transformOrigin: "50% 50%" });
    return () => {
      gsap.to(cols, { opacity: 1, y: 0, duration: 0.5, stagger: 0.014, ease: "site.out" });
      if (ring) gsap.to(ring, { opacity: 1, scale: 1, duration: 0.6, delay: 0.85, ease: "back.out(2)" });
    };
  });

  const weekCols = Array.from({ length: weeks }, (_, w) => w);

  return (
    <section aria-labelledby="calendar-heading" className="mx-auto max-w-7xl px-6 py-24 md:py-32">
      <Eyebrow>02 / EVERY DAY OF 2026</Eyebrow>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <RevealHeading
          id="calendar-heading"
          className="text-5xl font-bold tracking-tighter md:text-7xl"
          lines={[{ text: `${recap.totals.activeDays} days` }, { text: "with a commit.", className: "text-neutral-500" }]}
        />
        <p className="max-w-sm text-neutral-400">
          Each square is a day. The brighter it is, the more I committed. The ring marks the busiest day:{" "}
          <span className="text-white">{fmt(recap.totals.busiestDay.commits)} commits on {shortDate(busiest)}</span>.
        </p>
      </div>

      <div ref={boxRef} className="mt-12 -mx-6 overflow-x-auto px-6 pb-2 [scrollbar-width:thin]">
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full min-w-[760px]" role="img" aria-label={`Commits per day in 2026. Busiest day ${shortDate(busiest)} with ${recap.totals.busiestDay.commits} commits.`}>
          {months.map((m) => (
            <text key={m.label} x={m.x} y={12} className="fill-neutral-500 font-mono text-[10px]">
              {m.label}
            </text>
          ))}
          {[0, 2, 4, 6].map((r) => (
            <text key={r} x={0} y={TOP + r * STEP + 10} className="fill-neutral-600 font-mono text-[9px]">
              {WEEKDAYS[r]}
            </text>
          ))}
          {weekCols.map((w) => (
            <g key={w} data-week={w}>
              {Array.from({ length: 7 }, (_, r) => {
                const d = w * 7 + r - first;
                if (d < 0 || d >= recap.days) return null;
                const row = recap.daily[d];
                const n = focus === null ? dayTotals[d] : row[focus];
                const lv = level(n);
                const fill = lv === 0 ? HEAT[0] : focus === null ? HEAT[lv] : PROJECT_COLORS[focus];
                const opacity = lv === 0 || focus === null ? 1 : 0.25 + lv * 0.15;
                return (
                  <rect
                    key={r}
                    x={LEFT + w * STEP}
                    y={TOP + r * STEP}
                    width={CELL}
                    height={CELL}
                    rx={3}
                    fill={fill}
                    fillOpacity={opacity}
                    className="recap-cell outline-none"
                    {...tip(`${WEEKDAYS[r]} ${shortDate(d)}`, () => [
                      { value: fmt(dayTotals[d]), label: dayTotals[d] === 1 ? "commit" : "commits" },
                      ...row
                        .map((v, p) => ({ v, p }))
                        .filter((x) => x.v > 0 && !dim(x.p))
                        .sort((a, b) => b.v - a.v)
                        .map((x) => ({ color: PROJECT_COLORS[x.p], value: fmt(x.v), label: recap.projects[x.p].name })),
                    ])}
                  />
                );
              })}
            </g>
          ))}
          <rect
            x={LEFT + Math.floor((busiest + first) / 7) * STEP - 3}
            y={TOP + weekdayOf(busiest) * STEP - 3}
            width={CELL + 6}
            height={CELL + 6}
            rx={5}
            fill="none"
            stroke="#ffffff"
            strokeWidth={1.5}
            pointerEvents="none"
            data-ring
            style={{ transformBox: "fill-box" }}
          />
        </svg>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">
        Less
        {HEAT.map((c) => (
          <i key={c} aria-hidden="true" className="block h-3 w-3 rounded-[3px]" style={{ background: c }} />
        ))}
        More
        <span className="ml-4 normal-case tracking-normal text-neutral-600">0 · 1–2 · 3–5 · 6–10 · 11–20 · 21+ commits a day</span>
      </div>
    </section>
  );
}
