"use client";

import { useRef } from "react";
import CountUp from "@/components/ui/CountUp";
import Eyebrow from "@/components/ui/Eyebrow";
import RevealHeading from "@/components/ui/RevealHeading";
import { useRecap, useTip } from "@/components/recap/RecapContext";
import { useEntrance } from "@/components/recap/useEntrance";
import { EXTRA_COLORS, EXTRA_NAMES, MONTHS, MONTHS_LONG, PROJECT_COLORS, compact, dateOf, dayOf, fmt, pct, recap, shortDate, WEEKDAYS, weekdayOf } from "@/lib/recap";

const ORDINAL = ["", "1st", "2nd", "3rd", "4th", "5th"];
const nthSaturday = (d: number) => ORDINAL[Math.ceil(dateOf(d).getUTCDate() / 7)];
const hours = (min: number) => (min < 60 ? `${Math.round(min)} min` : `~${Math.round(min / 30) / 2} h`);

/**
 * Work outside the office: evenings after 7 pm and late nights on working
 * days, and every commit on a holiday (Sundays, and the 1st, 3rd and 5th
 * Saturday of the month). The numbers count up, the month columns grow, and
 * the year's holidays pop in one by one, lit where I worked them.
 */
export default function ExtraHours() {
  const { dim } = useRecap();
  const tip = useTip();
  const ref = useRef<HTMLElement>(null);
  const ex = recap.extra;
  const n = recap.totals.commits;

  const monthTot = ex.monthly.map((r) => r.reduce((a, b) => a + b, 0));
  const monthMax = Math.max(...monthTot, 1);
  const peak = monthTot.indexOf(Math.max(...monthTot));
  const prodTot = ex.byProject.map((r) => r.reduce((a, b) => a + b, 0));
  const prodOrder = prodTot.map((v, p) => ({ v, p })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const prodMax = prodOrder[0]?.v ?? 1;
  const lead = prodOrder[0]?.p ?? 0;
  const byMonth = MONTHS.map((_, m) => ex.holidayList.filter(([d]) => dateOf(d).getUTCMonth() === m));

  useEntrance(ref, ({ gsap }, el) => {
    const cols = el.querySelectorAll<HTMLElement>("[data-xcol]");
    const dots = el.querySelectorAll<HTMLElement>("[data-hol]");
    const bars = el.querySelectorAll<HTMLElement>("[data-xbar]");
    gsap.set(cols, { scaleY: 0, transformOrigin: "50% 100%" });
    gsap.set(dots, { scale: 0, opacity: 0 });
    gsap.set(bars, { scaleX: 0, transformOrigin: "0% 50%" });
    return () => {
      gsap.to(cols, { scaleY: 1, duration: 0.9, stagger: 0.05, ease: "site.out" });
      gsap.to(dots, { scale: 1, opacity: 1, duration: 0.45, stagger: 0.012, delay: 0.2, ease: "back.out(2.2)" });
      gsap.to(bars, { scaleX: 1, duration: 1, stagger: 0.07, delay: 0.3, ease: "site.out" });
    };
  }, 0.75);

  const tiles = [
    { label: "Extra commits", value: ex.commits, note: `${Math.round(pct(ex.commits, n))}% of the year’s commits` },
    { label: "Extra time, estimated", value: ex.hours, suffix: " h", note: `about ${Math.round(ex.hours / 9)} more office days` },
    { label: "Holidays worked", value: ex.holidays.worked, note: `of ${ex.holidays.total} days off, for ${fmt(ex.kind[2])} commits and ~${ex.holidayHours} h` },
    { label: "Evenings past 7 pm", value: ex.outDays, note: `of ${ex.workingDays} working days` },
  ];

  return (
    <section ref={ref} aria-labelledby="extra-heading" className="relative overflow-clip border-y border-white/5 bg-[#050807] py-24 md:py-36">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(40%_45%_at_85%_10%,rgba(167,243,208,0.08),transparent_70%)]" />
      <div className="relative mx-auto max-w-7xl px-6">
        <Eyebrow>07 / BEYOND OFFICE HOURS</Eyebrow>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <RevealHeading
            id="extra-heading"
            className="text-5xl font-bold tracking-tighter md:text-7xl"
            lines={[{ text: "After hours," }, { text: "when it counted.", className: "text-neutral-500" }]}
          />
          <p className="max-w-md text-neutral-400">
            Office hours are 10 am to 7 pm, Monday to Saturday; Sundays and the 1st, 3rd and 5th Saturdays are off. Everything outside that is extra:{" "}
            <span className="text-white">
              {Math.round(pct(monthTot[peak], ex.commits))}% of it in {MONTHS_LONG[peak]}, mostly on {recap.projects[lead].name}
            </span>
            .
          </p>
        </div>

        <dl className="mt-14 grid grid-cols-1 gap-px overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
          {tiles.map((x) => (
            <div key={x.label} className="bg-[#070b0a] p-7">
              <dt className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">{x.label}</dt>
              <dd className="mt-4 text-5xl font-bold tracking-tighter text-white md:text-6xl">
                <CountUp value={x.value} suffix={x.suffix} grouped />
              </dd>
              <dd className="mt-3 text-sm font-light text-neutral-400">{x.note}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-neutral-400">
          {EXTRA_NAMES.map((name, k) => (
            <span key={name} className="flex items-center gap-2">
              <i aria-hidden="true" className="block h-3 w-3 rounded-[3px]" style={{ background: EXTRA_COLORS[k] }} />
              {name} <span className="tabular-nums text-neutral-500">{fmt(ex.kind[k])}</span>
            </span>
          ))}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
          {/* Extra commits per month, by kind */}
          <div className="rounded-[1.75rem] border border-white/10 bg-black/40 p-6 md:p-8">
            <h3 className="text-lg font-semibold text-white">Month by month</h3>
            <p className="mt-1 text-sm text-neutral-500">Commits outside office hours, all products.</p>
            <div className="mt-8 flex h-60 gap-1.5 md:gap-3" role="img" aria-label={`Extra commits per month: ${MONTHS.map((m, i) => `${m} ${monthTot[i]}`).join(", ")}`}>
              {ex.monthly.map((row, m) => (
                <div key={m} className="flex h-full min-w-0 flex-1 flex-col items-center gap-2">
                  <div className="flex w-full flex-1 flex-col items-center justify-end gap-1.5">
                    <span className={`text-[11px] tabular-nums ${m === peak ? "font-semibold text-white" : "text-neutral-500"}`}>{monthTot[m] || ""}</span>
                    <div
                      data-xcol
                      className="recap-bar flex w-full max-w-[30px] flex-col-reverse gap-[2px] outline-none"
                      style={{ height: `${Math.max(monthTot[m] ? 3 : 1, (monthTot[m] / monthMax) * 80)}%` }}
                      {...tip(`${MONTHS_LONG[m]} 2026`, () => [
                        { value: fmt(monthTot[m]), label: "extra commits" },
                        ...row.map((v, k) => ({ color: EXTRA_COLORS[k], value: fmt(v), label: EXTRA_NAMES[k] })).filter((r) => r.value !== "0"),
                      ])}
                    >
                      {monthTot[m] === 0 ? (
                        <span className="block h-full rounded-[2px] bg-neutral-800" />
                      ) : (
                        row.map((v, k) =>
                          v ? (
                            <span key={k} className="block w-full min-h-[2px] last:rounded-t-[4px]" style={{ flex: `${v} 1 0`, background: EXTRA_COLORS[k] }} />
                          ) : null,
                        )
                      )}
                    </div>
                  </div>
                  <span className={`font-mono text-[10px] ${m === peak ? "text-white" : "text-neutral-600"}`}>{MONTHS[m].slice(0, 1)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Every holiday of the year */}
          <div className="rounded-[1.75rem] border border-white/10 bg-black/40 p-6 md:p-8">
            <h3 className="text-lg font-semibold text-white">Every holiday of 2026</h3>
            <p className="mt-1 text-sm text-neutral-500">
              {ex.holidays.total} days off: {ex.holidays.sun.total} Sundays and {ex.holidays.sat.total} Saturdays. Lit where I committed.
            </p>
            <ul className="mt-7 space-y-2.5">
              {byMonth.map((list, m) => (
                <li key={m} className="grid grid-cols-[2.25rem_1fr] items-center gap-2">
                  <span className="font-mono text-[10px] uppercase text-neutral-600">{MONTHS[m]}</span>
                  <span className="flex flex-wrap gap-1.5">
                    {list.map(([d, c]) => {
                      const sat = weekdayOf(d) === 5;
                      return (
                        <span
                          key={d}
                          data-hol
                          className={`recap-bar block h-4 w-4 outline-none ${sat ? "rounded-full" : "rounded-[4px]"}`}
                          style={c ? { background: EXTRA_COLORS[2], boxShadow: `0 0 14px ${EXTRA_COLORS[2]}` } : { background: "#171c1a" }}
                          {...tip(`${WEEKDAYS[weekdayOf(d)]} ${shortDate(d)}${sat ? ` · ${nthSaturday(d)} Saturday` : ""}`, () => [
                            c ? { color: EXTRA_COLORS[2], value: fmt(c), label: c === 1 ? "commit" : "commits" } : { value: "–", label: "a day off" },
                          ])}
                        />
                      );
                    })}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex gap-5 font-mono text-[10px] uppercase tracking-[0.15em] text-neutral-500">
              <span className="flex items-center gap-2">
                <i aria-hidden="true" className="block h-3 w-3 rounded-[3px] bg-neutral-600" /> Sunday
              </span>
              <span className="flex items-center gap-2">
                <i aria-hidden="true" className="block h-3 w-3 rounded-full bg-neutral-600" /> Saturday off
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.35fr]">
          {/* The holidays I worked */}
          <div className="rounded-[1.75rem] border border-white/10 bg-black/40 p-6 md:p-8">
            <h3 className="text-lg font-semibold text-white">The holidays I worked</h3>
            <ol className="mt-6 space-y-3">
              {ex.topHolidays.map((h) => {
                const d = dayOf(h.date);
                const sat = weekdayOf(d) === 5;
                return (
                  <li key={h.date} className="flex items-center gap-5 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
                    <div className="w-16 shrink-0 text-center">
                      <div className="text-3xl font-bold leading-none tracking-tight text-white">{dateOf(d).getUTCDate()}</div>
                      <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">{MONTHS[dateOf(d).getUTCMonth()]}</div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-neutral-300">{sat ? `${nthSaturday(d)} Saturday` : "Sunday"}</div>
                      <div className="mt-1 text-xs text-neutral-500">
                        {fmt(h.commits)} {h.commits === 1 ? "commit" : "commits"} · {hours(h.minutes)}
                      </div>
                    </div>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {h.products.map(([p]) => (
                        <span key={p} className="flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-neutral-300 transition-opacity duration-500" style={{ opacity: dim(p) ? 0.35 : 1 }}>
                          <i aria-hidden="true" className="block h-2 w-2 rounded-full" style={{ background: PROJECT_COLORS[p] }} />
                          {recap.projects[p].name}
                        </span>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Where the extra time went */}
          <div className="rounded-[1.75rem] border border-white/10 bg-black/40 p-6 md:p-8">
            <h3 className="text-lg font-semibold text-white">Where the extra time went</h3>
            <p className="mt-1 text-sm text-neutral-500">Extra commits per product, and the share of its commits they were.</p>
            <ul className="mt-6 space-y-3.5">
              {prodOrder.map(({ v, p }) => (
                <li key={p} className="grid grid-cols-[9.5rem_1fr_5.5rem] items-center gap-3 text-sm transition-opacity duration-500" style={{ opacity: dim(p) ? 0.3 : 1 }}>
                  <span className="flex items-center gap-2 truncate text-neutral-300">
                    <i aria-hidden="true" className="block h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: PROJECT_COLORS[p] }} />
                    {recap.projects[p].name}
                  </span>
                  <div className="h-4">
                    <div data-xbar className={`flex h-full ${v / prodMax > 0.12 ? "gap-[2px]" : ""}`} style={{ width: `${Math.max(2, (v / prodMax) * 100)}%` }}>
                      {ex.byProject[p].map((k, i) =>
                        k ? (
                          <span
                            key={i}
                            className="recap-seg block outline-none last:rounded-r-[4px]"
                            style={{ flex: `${k} 1 0`, background: EXTRA_COLORS[i] }}
                            {...tip(recap.projects[p].name, () => [{ color: EXTRA_COLORS[i], value: fmt(k), label: EXTRA_NAMES[i] }])}
                          />
                        ) : null,
                      )}
                    </div>
                  </div>
                  <span className="text-right tabular-nums text-neutral-300">
                    {fmt(v)} <span className="text-neutral-600">{Math.round(pct(v, recap.projects[p].commits))}%</span>
                  </span>
                </li>
              ))}
            </ul>
            <h4 className="mt-9 font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">Most extra commits, by piece of work</h4>
            <ol className="mt-4 divide-y divide-white/5">
              {ex.topWork.map((w) => (
                <li key={w.title} className="flex items-center justify-between gap-4 py-2.5 text-sm transition-opacity duration-500" style={{ opacity: dim(w.p) ? 0.3 : 1 }}>
                  <span className="flex min-w-0 items-center gap-2.5 text-neutral-300">
                    <i aria-hidden="true" className="block h-2 w-2 shrink-0 rounded-full" style={{ background: PROJECT_COLORS[w.p] }} />
                    <span className="truncate">{w.title}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-neutral-500">
                    <span className="text-white">{fmt(w.commits)}</span>
                    {w.holiday ? ` · ${fmt(w.holiday)} on holidays` : ""}
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-xs text-neutral-600">
              {compact(ex.lines)} lines changed in extra time. {Math.round(pct(prodTot[lead], ex.commits))}% of the extra commits were on {recap.projects[lead].name}.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
