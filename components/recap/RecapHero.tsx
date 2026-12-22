"use client";

import dynamic from "next/dynamic";
import TitleLine, { enterDelay } from "@/components/ui/TitleLine";
import { PROJECT_COLORS, fmt, recap } from "@/lib/recap";

const CommitGalaxy = dynamic(() => import("@/components/recap/CommitGalaxy"), { ssr: false });

/**
 * The opening screen: the year's commit count over a galaxy made of those
 * commits. The title is CSS-animated (TitleLine), so it paints before React
 * and is the page's largest paint; the number never counts up here (a
 * changing number in the hero once pushed the homepage's LCP to 12s).
 */
export default function RecapHero() {
  const t = recap.totals;
  return (
    <section aria-labelledby="recap-title" className="relative flex min-h-[100svh] flex-col overflow-clip pt-28 pb-16 md:flex-row md:items-center md:pb-20">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_55%_at_70%_55%,rgba(16,185,129,0.10),transparent_70%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-[1] hidden w-[55%] bg-gradient-to-r from-black via-black/70 to-transparent md:block" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-40 bg-gradient-to-t from-black to-transparent" />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-6">
        <p style={enterDelay(60)} className="hero-in mb-6 font-mono text-sm text-emerald-400">
          2026 / RECAP · GRAVITONES
        </p>
        <h1 id="recap-title" className="text-[clamp(3.5rem,11vw,10rem)] font-bold leading-[0.86] tracking-tighter">
          <TitleLine delay={120}>2026,</TitleLine>{" "}
          <TitleLine delay={240} className="text-neutral-500">
            in commits.
          </TitleLine>
        </h1>
        <p style={enterDelay(420)} className="hero-in mt-8 max-w-xl border-l-2 border-emerald-500/30 pl-6 text-lg font-light leading-relaxed text-neutral-300 md:text-xl">
          A year of building at Gravitones, told by its git history:{" "}
          <strong className="font-semibold text-white">{fmt(t.commits)} commits</strong> across{" "}
          <strong className="font-semibold text-white">{t.projects} products</strong> and {t.repos} repositories, from
          mobile apps to admin portals to the APIs behind them.
        </p>

        <div style={enterDelay(560)} className="hero-in mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">
          <span className="text-neutral-400">Each dot is one commit</span>
          <span className="flex items-center gap-1.5" aria-hidden="true">
            {PROJECT_COLORS.map((c) => (
              <i key={c} className="block h-2 w-2 rounded-full" style={{ background: c }} />
            ))}
          </span>
          <span>one arm per product · January at the centre, December at the rim</span>
        </div>
      </div>

      {/* On a phone the galaxy sits under the text; from md up it fills the right of the screen behind it. */}
      <CommitGalaxy className="relative -mt-4 h-[46svh] w-full shrink-0 md:absolute md:inset-0 md:left-[34%] md:mt-0 md:h-auto md:w-auto" />

      <a
        href="#recap-numbers"
        style={enterDelay(800)}
        className="hero-in absolute bottom-8 left-1/2 z-10 -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.3em] text-neutral-500 transition-colors hover:text-white"
      >
        Scroll the year ↓
      </a>
    </section>
  );
}
