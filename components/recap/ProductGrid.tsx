"use client";

import Link from "next/link";
import { useRef } from "react";
import SpotlightCard from "@/components/bits/SpotlightCard";
import Eyebrow from "@/components/ui/Eyebrow";
import RevealHeading from "@/components/ui/RevealHeading";
import { useRecap, useTip } from "@/components/recap/RecapContext";
import { useReveal } from "@/lib/useReveal";
import { MONTHS, PROJECT_COLORS, compact, fmt, pct, recap, shortIso } from "@/lib/recap";

/** A ring for "my share of the commits": the arc is the share. */
function ShareRing({ value, color }: { value: number; color: string }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 56 56" className="h-14 w-14 -rotate-90" aria-hidden="true">
      <circle cx={28} cy={28} r={r} fill="none" stroke="#262626" strokeWidth={5} />
      <circle cx={28} cy={28} r={r} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} />
    </svg>
  );
}

/**
 * The seven products, biggest first. Each card: commits, lines, days, my
 * share of the repos' commits, and a month-by-month strip of the year.
 */
export default function ProductGrid() {
  const { dim, setFocus, focus } = useRecap();
  const tip = useTip();
  const gridRef = useRef<HTMLOListElement>(null);
  useReveal(gridRef, { items: true, y: 40, stagger: 0.08, duration: 0.8 });

  const order = recap.projects.map((p, i) => ({ p, i })).sort((a, b) => b.p.commits - a.p.commits);

  return (
    <section aria-labelledby="products-heading" className="mx-auto max-w-7xl px-6 py-24 md:py-36">
      <Eyebrow>04 / SEVEN PRODUCTS</Eyebrow>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <RevealHeading
          id="products-heading"
          className="text-5xl font-bold tracking-tighter md:text-7xl"
          lines={[{ text: "Where the" }, { text: "commits went.", className: "text-neutral-500" }]}
        />
        <p className="max-w-sm text-neutral-400">
          Ordered by commits. The ring is my share of all commits in that product&apos;s repos. Click a card&apos;s dot to focus it everywhere.
        </p>
      </div>

      <ol ref={gridRef} className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {order.map(({ p, i }, rank) => {
          const color = PROJECT_COLORS[i];
          const lines = p.add + p.del;
          const monthMax = Math.max(1, ...recap.monthly.map((r) => r[i][0]));
          return (
            <li key={p.name} className={`transition-opacity duration-500 ${rank === 0 ? "md:col-span-2 lg:col-span-3" : ""}`} style={{ opacity: dim(i) ? 0.35 : 1 }}>
              <SpotlightCard spotlightColor={color} intensity={0.16} spotlightSize={360} borderGlow={0.9} className="h-full rounded-[1.75rem]">
                <article className="relative flex h-full flex-col p-7 md:p-8">
                  <span aria-hidden="true" className="absolute inset-x-8 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)` }} />
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.25em] text-neutral-500">
                        <button
                          type="button"
                          onClick={() => setFocus(i)}
                          aria-pressed={focus === i}
                          aria-label={`Focus ${p.name} in every chart`}
                          className="h-3 w-3 rounded-full ring-2 ring-transparent ring-offset-2 ring-offset-neutral-950 transition hover:ring-white/50 aria-pressed:ring-white"
                          style={{ background: color }}
                        />
                        No. {rank + 1}
                      </div>
                      <h3 className="mt-3 text-2xl font-bold tracking-tight text-white md:text-3xl">{p.name}</h3>
                      <p className="mt-1 text-sm text-neutral-400">{p.role}</p>
                    </div>
                    <div className="relative shrink-0" title={`${p.share}% of the commits in its repos are mine`}>
                      <ShareRing value={p.share} color={color} />
                      <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-white">{p.share}%</span>
                    </div>
                  </div>

                  <dl className="mt-8 grid grid-cols-3 gap-4">
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">Commits</dt>
                      <dd className="mt-1 text-3xl font-bold tracking-tight text-white">{fmt(p.commits)}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">Lines</dt>
                      <dd className="mt-1 text-3xl font-bold tracking-tight text-white">{compact(lines)}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">Days</dt>
                      <dd className="mt-1 text-3xl font-bold tracking-tight text-white">{fmt(p.activeDays)}</dd>
                    </div>
                  </dl>

                  {/* The year for this product, one column per month. */}
                  <div className={`mt-8 flex items-end gap-[3px] ${rank === 0 ? "h-24" : "h-16"}`} role="img" aria-label={`${p.name}: commits per month`}>
                    {recap.monthly.map((row, m) => {
                      const v = row[i][0];
                      return (
                        <span
                          key={m}
                          className="recap-bar block flex-1 rounded-t-[3px] outline-none"
                          style={{ height: `${Math.max(v ? 6 : 2, (v / monthMax) * 100)}%`, background: v ? color : "#1f1f1f" }}
                          {...tip(`${p.name} · ${MONTHS[m]}`, () => [{ color, value: fmt(v), label: "commits" }, { value: compact(row[i][1]), label: "lines" }])}
                        />
                      );
                    })}
                  </div>
                  <div className="mt-2 flex justify-between font-mono text-[10px] text-neutral-600">
                    <span>Jan</span>
                    <span>Dec</span>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-7 text-xs text-neutral-500">
                    <span>
                      {p.first && p.last ? `${shortIso(p.first)} – ${shortIso(p.last)}` : ""} · {Math.round(pct(p.commits, recap.totals.commits))}% of the year
                    </span>
                    {p.slug && (
                      <Link href={`/works/${p.slug}`} className="font-bold uppercase tracking-[0.2em] text-white transition-colors hover:text-emerald-400">
                        Case study →
                      </Link>
                    )}
                  </div>
                </article>
              </SpotlightCard>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
