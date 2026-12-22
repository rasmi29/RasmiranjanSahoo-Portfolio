"use client";

import { useRef } from "react";
import Eyebrow from "@/components/ui/Eyebrow";
import RevealHeading from "@/components/ui/RevealHeading";
import { useRecap, useTip } from "@/components/recap/RecapContext";
import { useEntrance } from "@/components/recap/useEntrance";
import { PROJECT_COLORS, WEEKDAYS, fmt, pct, recap } from "@/lib/recap";

const SIZE = 520;
const C = SIZE / 2;
const R0 = 92;
const R1 = 236;

/** An annular wedge from radius a to b over angles t0..t1 (radians, 0 = midnight at the top). */
function wedge(a: number, b: number, t0: number, t1: number) {
  const p = (r: number, t: number) => `${C + r * Math.sin(t)},${C - r * Math.cos(t)}`;
  return `M${p(a, t0)}L${p(b, t0)}A${b},${b} 0 0 1 ${p(b, t1)}L${p(a, t1)}A${a},${a} 0 0 0 ${p(a, t0)}Z`;
}

/**
 * When the commits happened: a 24-hour clock whose spokes are stacked by
 * product, and the week beside it. The spokes grow out of the centre as the
 * section arrives.
 */
export default function CodeClock() {
  const { dim, focus } = useRecap();
  const tip = useTip();
  const ref = useRef<HTMLElement>(null);
  const t = recap.totals;
  const ex = recap.extra;

  const hours = Array.from({ length: 24 }, (_, h) => recap.projects.map((_, p) => recap.hourWeek[p].reduce((s, day) => s + day[h], 0)));
  const hourTot = hours.map((r) => r.reduce((a, b) => a + b, 0));
  const max = Math.max(...hourTot);
  const week = WEEKDAYS.map((_, d) => recap.projects.map((_, p) => recap.hourWeek[p][d].reduce((a, b) => a + b, 0)));
  const weekTot = week.map((r) => (focus === null ? r.reduce((a, b) => a + b, 0) : r[focus]));
  const weekMax = Math.max(...weekTot, 1);
  const peakHour = hourTot.indexOf(max);

  useEntrance(ref, ({ gsap }, el) => {
    const spokes = el.querySelectorAll<SVGGElement>("[data-spoke]");
    const bars = el.querySelectorAll<HTMLElement>("[data-day]");
    gsap.set(spokes, { scale: 0, svgOrigin: `${C} ${C}`, opacity: 0 });
    gsap.set(bars, { scaleY: 0, transformOrigin: "50% 100%" });
    return () => {
      gsap.to(spokes, {
        scale: 1,
        opacity: 1,
        duration: 1,
        stagger: { each: 0.035, from: peakHour },
        ease: "site.out",
      });
      gsap.to(bars, {
        scaleY: 1,
        duration: 0.9,
        stagger: 0.06,
        delay: 0.3,
        ease: "site.out",
      });
    };
  });

  const n = t.commits;
  return (
    <section ref={ref} aria-labelledby="clock-heading" className="mx-auto max-w-7xl px-6 py-24 md:py-36">
      <Eyebrow>06 / AROUND THE CLOCK</Eyebrow>
      <RevealHeading
        id="clock-heading"
        className="text-5xl font-bold tracking-tighter md:text-7xl"
        lines={[{ text: "Day shifts," }, { text: "not all-nighters.", className: "text-neutral-500" }]}
      />

      <div className="mt-14 grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
        <div className="relative mx-auto w-full max-w-[520px]">
          <svg
            viewBox={`-34 -34 ${SIZE + 68} ${SIZE + 68}`}
            className="block h-auto w-full"
            role="img"
            aria-label={`Commits by hour of day. Busiest hour ${peakHour}:00. ${Math.round(pct(t.office, n))}% in office hours, 10:00 to 19:00 on working days.`}
          >
            <circle cx={C} cy={C} r={R1 + 10} fill="none" stroke="#1a1a1a" />
            <circle cx={C} cy={C} r={R0 - 6} fill="none" stroke="#1a1a1a" />
            {/* Office hours, 10:00–19:00 */}
            <path d={wedge(R1 + 14, R1 + 18, (10 / 24) * Math.PI * 2, (19 / 24) * Math.PI * 2)} fill="#34d399" opacity={0.6} />
            {hours.map((row, h) => {
              const t0 = (h / 24) * Math.PI * 2 + 0.02;
              const t1 = ((h + 1) / 24) * Math.PI * 2 - 0.02;
              let r = R0;
              return (
                <g
                  key={h}
                  data-spoke
                  className="outline-none"
                  {...tip(`${String(h).padStart(2, "0")}:00 – ${String(h).padStart(2, "0")}:59`, () => [
                    { value: fmt(hourTot[h]), label: "commits" },
                    ...row
                      .map((v, p) => ({ v, p }))
                      .filter((x) => x.v > 0)
                      .sort((a, b) => b.v - a.v)
                      .map((x) => ({
                        color: PROJECT_COLORS[x.p],
                        value: fmt(x.v),
                        label: recap.projects[x.p].name,
                      })),
                  ])}
                >
                  <path d={wedge(R0, R1, t0, t1)} fill="transparent" />
                  {row.map((v, p) => {
                    if (!v) return null;
                    const a = r;
                    r += (v / max) * (R1 - R0);
                    return (
                      <path key={p} d={wedge(a, r, t0, t1)} fill={PROJECT_COLORS[p]} className="transition-opacity duration-500" style={{ opacity: dim(p) ? 0.12 : 1 }} />
                    );
                  })}
                </g>
              );
            })}
            {[0, 6, 12, 18].map((h) => {
              const a = (h / 24) * Math.PI * 2;
              return (
                <text key={h} x={C + (R1 + 34) * Math.sin(a)} y={C - (R1 + 34) * Math.cos(a) + 4} textAnchor="middle" className="fill-neutral-500 font-mono text-[13px]">
                  {String(h).padStart(2, "0")}
                </text>
              );
            })}
            <text x={C} y={C - 8} textAnchor="middle" className="fill-white text-[44px] font-bold">
              {Math.round(pct(t.office, n))}%
            </text>
            <text x={C} y={C + 20} textAnchor="middle" className="fill-neutral-400 text-[13px]">
              in office hours
            </text>
          </svg>
        </div>

        <div>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[1.5rem] border border-white/10 bg-white/10">
            {[
              {
                k: "Busiest hour",
                v: `${String(peakHour).padStart(2, "0")}:00`,
                s: `${fmt(max)} commits in that hour`,
              },
              {
                k: "Evenings",
                v: `${Math.round(pct(ex.kind[0], n))}%`,
                s: `${fmt(ex.kind[0])} commits, 7 – 10 pm`,
              },
              {
                k: "Late nights",
                v: `${Math.round(pct(ex.kind[1], n))}%`,
                s: `${fmt(ex.kind[1])} commits after 10 pm`,
              },
              {
                k: "On holidays",
                v: `${Math.round(pct(ex.kind[2], n))}%`,
                s: `${fmt(ex.kind[2])} commits on ${ex.holidays.worked} of ${ex.holidays.total} holidays`,
              },
            ].map((x) => (
              <div key={x.k} className="bg-neutral-950 p-6">
                <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">{x.k}</dt>
                <dd className="mt-2 text-4xl font-bold tracking-tight text-white">{x.v}</dd>
                <dd className="mt-1 text-sm text-neutral-400">{x.s}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 rounded-[1.5rem] border border-white/10 bg-neutral-950/70 p-6">
            <h3 className="text-sm font-semibold text-white">Through the week</h3>
            <div className="mt-6 flex h-44 gap-3" role="img" aria-label={`Commits per weekday: ${WEEKDAYS.map((d, i) => `${d} ${weekTot[i]}`).join(", ")}`}>
              {WEEKDAYS.map((d, i) => (
                <div key={d} className="flex h-full flex-1 flex-col items-center gap-2">
                  <div className="flex w-full flex-1 flex-col items-center justify-end gap-2">
                    <span className="text-xs tabular-nums text-neutral-400">{fmt(weekTot[i])}</span>
                    <span
                      data-day
                      className="recap-bar block w-full max-w-[28px] rounded-t-[4px] outline-none"
                      style={{
                        height: `${Math.max(2, (weekTot[i] / weekMax) * 76)}%`,
                        background: focus === null ? (i >= 5 ? "#5a6b86" : "#34d399") : PROJECT_COLORS[focus],
                      }}
                      {...tip(d, () => [{ value: fmt(weekTot[i]), label: "commits" }])}
                    />
                  </div>
                  <span className="font-mono text-[11px] text-neutral-500">{d}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
