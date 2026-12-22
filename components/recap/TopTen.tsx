"use client";

import Link from "next/link";
import { useRef } from "react";
import Eyebrow from "@/components/ui/Eyebrow";
import RevealHeading from "@/components/ui/RevealHeading";
import { useRecap } from "@/components/recap/RecapContext";
import { useEntrance } from "@/components/recap/useEntrance";
import { PROJECT_COLORS, compact, fmt, recap, shortIso } from "@/lib/recap";

/**
 * The ten biggest pieces of work, each a group of related commits: every
 * product's largest piece first, then the rest by lines changed. Rows slide
 * in one after another, and each one's bar draws to its size.
 */
export default function TopTen() {
  const { dim } = useRecap();
  const ref = useRef<HTMLOListElement>(null);
  const max = recap.top[0]?.lines ?? 1;

  useEntrance(ref, ({ gsap }, el) => {
    const rows = el.querySelectorAll<HTMLElement>("[data-row]");
    const bars = el.querySelectorAll<HTMLElement>("[data-len]");
    gsap.set(rows, { opacity: 0, x: -40 });
    gsap.set(bars, { scaleX: 0, transformOrigin: "0% 50%" });
    return () => {
      gsap.to(rows, { opacity: 1, x: 0, duration: 0.8, stagger: 0.09 });
      gsap.to(bars, { scaleX: 1, duration: 1.2, stagger: 0.09, delay: 0.2 });
    };
  }, 0.95);

  return (
    <section aria-labelledby="top-heading" className="mx-auto max-w-7xl px-6 py-24 md:py-36">
      <Eyebrow>09 / TOP 10 PIECES OF WORK</Eyebrow>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <RevealHeading
          id="top-heading"
          className="text-5xl font-bold tracking-tighter md:text-7xl"
          lines={[{ text: "The ten that" }, { text: "mattered most.", className: "text-neutral-500" }]}
        />
        <p className="max-w-sm text-neutral-400">Related commits grouped into pieces of work. Each product&apos;s biggest is in, then the rest by lines changed.</p>
      </div>

      <ol ref={ref} className="mt-14 divide-y divide-white/10 border-y border-white/10">
        {recap.top.map((g, k) => {
          const color = PROJECT_COLORS[g.p];
          const slug = recap.projects[g.p].slug;
          return (
            <li key={g.title} data-row className="group grid gap-x-8 gap-y-3 py-8 transition-opacity duration-500 md:grid-cols-[5rem_1fr_15rem]" style={{ opacity: dim(g.p) ? 0.3 : 1 }}>
              <span className="text-5xl font-bold tracking-tighter text-neutral-700 transition-colors duration-500 group-hover:text-white md:text-6xl">
                {String(k + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="flex items-center gap-3 text-xl font-bold tracking-tight text-white md:text-2xl">
                  <i aria-hidden="true" className="block h-3 w-3 shrink-0 rounded-full" style={{ background: color, boxShadow: `0 0 18px ${color}` }} />
                  {g.title}
                </h3>
                <p className="mt-2 max-w-2xl font-light leading-relaxed text-neutral-400">{g.summary}</p>
              </div>
              <div className="flex flex-col justify-center gap-3">
                <div className="h-1.5 w-full rounded-full bg-neutral-900">
                  <span data-len className="block h-full rounded-full" style={{ width: `${(g.lines / max) * 100}%`, background: color }} />
                </div>
                <div className="flex flex-wrap justify-between gap-2 font-mono text-[11px] text-neutral-500">
                  <span>{compact(g.lines)} lines · {fmt(g.commits)} commits</span>
                  <span>{shortIso(g.first)} – {shortIso(g.last)}</span>
                </div>
                {slug && (
                  <Link href={`/works/${slug}`} className="text-xs font-bold uppercase tracking-[0.2em] text-neutral-300 transition-colors hover:text-emerald-400">
                    Case study →
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
