"use client";

import { useRecap } from "@/components/recap/RecapContext";
import { PROJECT_COLORS, recap } from "@/lib/recap";

/**
 * The product switch that rides along under the header: pick one and every
 * chart below lights that product and dims the rest. Pick it again, or All,
 * to see the whole year.
 */
export default function ProjectRail() {
  const { focus, setFocus } = useRecap();
  return (
    <div className="sticky top-20 z-30 border-y border-white/5 bg-black/85 md:bg-black/60 md:backdrop-blur-md">
      <div
        role="toolbar"
        aria-label="Focus one product in every chart"
        className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-6 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <span className="mr-2 shrink-0 font-mono text-[10px] uppercase tracking-[0.25em] text-neutral-500">Focus</span>
        <button
          type="button"
          aria-pressed={focus === null}
          onClick={() => setFocus(null)}
          className="recap-chip shrink-0"
        >
          All products
        </button>
        {recap.projects.map((p, i) => (
          <button key={p.name} type="button" aria-pressed={focus === i} onClick={() => setFocus(i)} className="recap-chip shrink-0">
            <i aria-hidden="true" className="block h-2.5 w-2.5 rounded-[3px]" style={{ background: PROJECT_COLORS[i] }} />
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}
