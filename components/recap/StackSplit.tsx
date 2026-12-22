"use client";

import { useRef } from "react";
import Eyebrow from "@/components/ui/Eyebrow";
import RevealHeading from "@/components/ui/RevealHeading";
import { useRecap, useTip } from "@/components/recap/RecapContext";
import { useEntrance } from "@/components/recap/useEntrance";
import { CAT_COLORS, CAT_INK, CAT_NAMES, PROJECT_COLORS, compact, fmt, pct, recap } from "@/lib/recap";

const TYPE_NAMES: Record<string, string> = { feature: "Features", fix: "Fixes", refactor: "Refactors", style: "Styling", chore: "Setup & chores", docs: "Docs", test: "Tests" };

/**
 * Across the stack: how the year split between websites, apps and backends
 * (by commits and by lines), the languages it was written in, and what kind
 * of work the commits were. Bars grow from zero as the section arrives.
 */
export default function StackSplit() {
  const { focus, dim } = useRecap();
  const tip = useTip();
  const ref = useRef<HTMLElement>(null);

  const sel = focus === null ? recap.projects : [recap.projects[focus]];
  const catLines = [0, 1, 2, 3].map((c) => sel.reduce((s, p) => s + p.cat[c], 0));
  const catCommits = [0, 1, 2, 3].map((c) => sel.reduce((s, p) => s + p.catCommits[c], 0));
  const langTotals = recap.langs.map((_, l) => recap.projects.reduce((s, p) => s + p.lang[l], 0));
  const langOrder = recap.langs.map((_, l) => l).filter((l) => langTotals[l] > 0).sort((a, b) => langTotals[b] - langTotals[a]).slice(0, 6);
  const langAll = langTotals.reduce((a, b) => a + b, 0);
  const langMax = Math.max(...langOrder.map((l) => langTotals[l]));
  const types = recap.types.map((t, k) => ({ t, n: sel.reduce((s, p) => s + p.types[k], 0) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const typeAll = types.reduce((s, x) => s + x.n, 0);

  useEntrance(ref, ({ gsap }, el) => {
    const grow = el.querySelectorAll<HTMLElement>("[data-grow]");
    gsap.set(grow, { scaleX: 0, transformOrigin: "0% 50%" });
    return () => gsap.to(grow, { scaleX: 1, duration: 1.1, stagger: 0.05, ease: "site.out" });
  });

  const segRow = (label: string, values: number[]) => {
    const tot = values.reduce((a, b) => a + b, 0) || 1;
    return (
      <div className="grid grid-cols-[5.5rem_1fr] items-center gap-4">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">{label}</span>
        <div data-grow className="flex h-12 gap-[2px] md:h-14" role="img" aria-label={`${label}: ${values.map((v, c) => `${CAT_NAMES[c]} ${Math.round(pct(v, tot))}%`).join(", ")}`}>
          {values.map((v, c) =>
            v ? (
              <div
                key={c}
                className="recap-seg flex min-w-0 items-center overflow-hidden rounded-[4px] px-3 text-sm font-semibold outline-none"
                style={{ flex: `${v / tot} 1 0`, background: CAT_COLORS[c], color: CAT_INK[c] }}
                {...tip(label, () => [{ color: CAT_COLORS[c], value: `${Math.round(pct(v, tot))}%`, label: `${CAT_NAMES[c]} · ${fmt(v)}` }])}
              >
                {v / tot > 0.09 && <span className="truncate">{Math.round(pct(v, tot))}%</span>}
              </div>
            ) : null,
          )}
        </div>
      </div>
    );
  };

  return (
    <section ref={ref} aria-labelledby="stack-heading" className="mx-auto max-w-7xl px-6 py-24 md:py-36">
      <Eyebrow>05 / ACROSS THE STACK</Eyebrow>
      <RevealHeading
        id="stack-heading"
        className="text-5xl font-bold tracking-tighter md:text-7xl"
        lines={[{ text: "Web, app" }, { text: "and backend.", className: "text-neutral-500" }]}
      />

      <div className="mt-14 rounded-[1.75rem] border border-white/10 bg-neutral-950/70 p-6 md:p-10">
        <div className="mb-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-neutral-400">
          {CAT_NAMES.map((n, c) => (
            <span key={n} className="flex items-center gap-2">
              <i aria-hidden="true" className="block h-3 w-3 rounded-[3px]" style={{ background: CAT_COLORS[c] }} />
              {n}
            </span>
          ))}
          <span className="ml-auto text-neutral-600">{focus === null ? "All products" : recap.projects[focus].name}</span>
        </div>
        <div className="space-y-4">
          {segRow("Lines", catLines)}
          {segRow("Commits", catCommits)}
        </div>
        <p className="mt-6 text-sm text-neutral-500">Every changed file is labelled by the folder it lives in. A commit counts under the part of the stack it changed most.</p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-[1.75rem] border border-white/10 bg-neutral-950/70 p-6 md:p-10">
          <h3 className="text-lg font-semibold text-white">Written in</h3>
          <p className="mt-1 text-sm text-neutral-500">Lines changed per language, split by product.</p>
          <ul className="mt-8 space-y-4">
            {langOrder.map((l) => (
              <li key={l} className="grid grid-cols-[8.5rem_1fr_3.5rem] items-center gap-3 text-sm">
                <span className="text-neutral-300">{recap.langs[l]}</span>
                <div className="flex h-5 items-stretch" style={{ width: `${Math.max(2, (langTotals[l] / langMax) * 100)}%` }}>
                  <div data-grow className={`flex w-full ${langTotals[l] / langMax > 0.12 ? "gap-[2px]" : ""}`}>
                    {recap.projects.map((p, i) =>
                      p.lang[l] ? (
                        <span
                          key={i}
                          className="recap-seg block rounded-[2px] outline-none transition-opacity duration-500 last:rounded-r-[4px]"
                          style={{ flex: `${p.lang[l]} 1 0`, background: PROJECT_COLORS[i], opacity: dim(i) ? 0.15 : 1 }}
                          {...tip(recap.langs[l], () => [{ color: PROJECT_COLORS[i], value: compact(p.lang[l]), label: `${p.name} · ${Math.round(pct(p.lang[l], langTotals[l]))}% of it` }])}
                        />
                      ) : null,
                    )}
                  </div>
                </div>
                <span className="text-right tabular-nums text-neutral-400">{pct(langTotals[l], langAll).toFixed(1)}%</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-[1.75rem] border border-white/10 bg-neutral-950/70 p-6 md:p-10">
          <h3 className="text-lg font-semibold text-white">What the commits were</h3>
          <p className="mt-1 text-sm text-neutral-500">Read from the commit messages.</p>
          <ul className="mt-8 space-y-4">
            {types.map((x) => (
              <li key={x.t} className="grid grid-cols-[7.5rem_1fr_3rem] items-center gap-3 text-sm">
                <span className="text-neutral-300">{TYPE_NAMES[x.t] ?? x.t}</span>
                <div className="h-5">
                  <span data-grow className="block h-full rounded-r-[4px] bg-emerald-400/80" style={{ width: `${Math.max(1.5, (x.n / types[0].n) * 100)}%` }} />
                </div>
                <span className="text-right tabular-nums text-neutral-400">{Math.round(pct(x.n, typeAll))}%</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
