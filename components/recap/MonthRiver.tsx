"use client";

import { useMemo, useRef, useState } from "react";
import Eyebrow from "@/components/ui/Eyebrow";
import { useRecap } from "@/components/recap/RecapContext";
import { useLazyGsap } from "@/lib/useLazyGsap";
import { MONTHS, MONTHS_LONG, PROJECT_COLORS, compact, fmt, recap } from "@/lib/recap";

const W = 1200;
const H = 460;
const PAD = { l: 8, r: 8, t: 24, b: 34 };

/** Monotone cubic through the points, so the stream never overshoots below zero. */
function smoothPath(pts: [number, number][]) {
  if (pts.length < 2) return "";
  const n = pts.length;
  const dx = pts.map((p, i) => (i < n - 1 ? pts[i + 1][0] - p[0] : 0));
  const m = pts.map((p, i) => (i < n - 1 ? (pts[i + 1][1] - p[1]) / dx[i] : 0));
  const t = pts.map((_, i) => (i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2));
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${pts[i][0] + h},${pts[i][1] + t[i] * h} ${pts[i + 1][0] - h},${pts[i + 1][1] - t[i + 1] * h} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
}

/** What happened in a month, in a line. Shown as the scrub passes it. */
const NOTES: Record<number, string> = {
  0: "Vedrastores: three web portals on Firebase",
  2: "Vedrastores buyer and rider apps",
  4: "Hike Cinema and Bidyasagar begin",
  6: "Bookiee and Devee Kitchen in full flight",
  8: "Zyrilo starts: app, API and admin",
  10: "The peak: 720 commits in a month",
  11: "Still shipping: the last commit of the year lands on 21 Dec",
};

/**
 * Commits per month, stacked by product, drawn left to right as you scroll:
 * the section pins and the year unrolls, with the month under the edge
 * called out. Under reduced motion it is simply the finished chart.
 */
export default function MonthRiver() {
  const { dim, showTip, hideTip } = useRecap();
  const trackRef = useRef<HTMLDivElement>(null);
  const [month, setMonth] = useState(11);

  const totals = recap.monthly.map((r) => r.reduce((a, x) => a + x[0], 0));
  const max = Math.max(...totals) * 1.08;
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (i / 11) * iw;
  const y = (v: number) => PAD.t + ih - (v / max) * ih;

  const bands = useMemo(() => {
    const base = new Array(12).fill(0);
    return recap.projects.map((_, p) => {
      const lo = base.slice();
      const hi = base.map((v, i) => v + recap.monthly[i][p][0]);
      hi.forEach((v, i) => (base[i] = v));
      const top = smoothPath(hi.map((v, i) => [x(i), y(v)]));
      const bottom = smoothPath(lo.map((v, i) => [x(i), y(v)]).reverse() as [number, number][]);
      return { p, area: `${top}L${bottom.slice(1)}Z`, top };
    });
    // x and y only depend on constants.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLazyGsap(trackRef, ({ gsap, ScrollTrigger }, track) => {
    const clip = track.querySelector<SVGRectElement>("[data-clip]");
    const edge = track.querySelector<SVGLineElement>("[data-edge]");
    if (!clip || !edge) return;
    gsap.set(clip, { attr: { width: 0 } });
    gsap.set(edge, { attr: { x1: PAD.l, x2: PAD.l }, opacity: 1 });
    setMonth(0);
    let current = 0;
    const apply = (progress: number) => {
      const w = PAD.l + progress * iw;
      gsap.set(clip, { attr: { width: w + 2 } });
      gsap.set(edge, { attr: { x1: w, x2: w }, opacity: progress > 0.995 ? 0 : 1 });
      const m = Math.min(11, Math.round(progress * 11));
      if (m !== current) {
        current = m;
        setMonth(m);
      }
    };
    const st = ScrollTrigger.create({
      trigger: track,
      start: "top top+=80",
      end: "bottom bottom",
      scrub: 0.6,
      onUpdate: (self) => apply(self.progress),
    });
    // Arriving already part-way down (a reload, the back button), start there.
    apply(st.progress);
    return () => {
      st.kill();
      setMonth(11);
    };
  });

  const m = month;
  const mTotal = totals[m];
  const mLines = recap.monthly[m].reduce((a, v) => a + v[1], 0);
  const leader = recap.monthly[m].map((v, p) => ({ v: v[0], p })).sort((a, b) => b.v - a.v)[0];

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
    const i = Math.max(0, Math.min(11, Math.round((((e.clientX - r.left) / r.width) * W - PAD.l) / (iw / 11))));
    showTip(e, `${MONTHS_LONG[i]} 2026`, [
      { value: fmt(totals[i]), label: "commits" },
      ...recap.projects
        .map((pr, p) => ({ p, v: recap.monthly[i][p][0], name: pr.name }))
        .filter((r) => r.v > 0)
        .reverse()
        .map((r) => ({ color: PROJECT_COLORS[r.p], value: fmt(r.v), label: r.name })),
    ]);
  };

  return (
    <section aria-labelledby="river-heading" className="relative">
      <div ref={trackRef} className="recap-river-track">
        <div className="recap-river-sticky mx-auto flex max-w-7xl flex-col justify-center px-6">
          <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <Eyebrow>03 / MONTH BY MONTH</Eyebrow>
              <h2 id="river-heading" className="text-4xl font-bold tracking-tighter md:text-6xl">
                The year, <span className="text-neutral-500">unrolled.</span>
              </h2>
            </div>
            <div className="min-h-[4.5rem] md:text-right" aria-live="polite">
              <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-emerald-400">{MONTHS_LONG[m]}</div>
              <div className="text-3xl font-bold tracking-tight md:text-4xl">
                {fmt(mTotal)} <span className="text-neutral-500">commits</span>
              </div>
              <div className="text-sm text-neutral-400">
                {compact(mLines)} lines{leader?.v ? ` · most on ${recap.projects[leader.p].name}` : ""}
              </div>
            </div>
          </div>

          <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto max-h-[56vh] w-full" role="img" aria-label="Commits per month in 2026, stacked by product">
            <defs>
              <clipPath id="river-clip">
                <rect data-clip x={0} y={0} width={W} height={H} />
              </clipPath>
            </defs>
            {[0.25, 0.5, 0.75, 1].map((f) => (
              <g key={f}>
                <line x1={PAD.l} x2={W - PAD.r} y1={y(max * f * 0.92)} y2={y(max * f * 0.92)} stroke="#1f1f1f" strokeWidth={1} />
                <text x={PAD.l} y={y(max * f * 0.92) - 6} className="fill-neutral-600 font-mono text-[11px]">
                  {fmt(Math.round((max * f * 0.92) / 10) * 10)}
                </text>
              </g>
            ))}
            <line x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} stroke="#333" strokeWidth={1} />
            <g clipPath="url(#river-clip)">
              {bands.map((b) => (
                <g key={b.p} className="transition-opacity duration-500" style={{ opacity: dim(b.p) ? 0.12 : 1 }}>
                  <path d={b.area} fill={PROJECT_COLORS[b.p]} fillOpacity={0.28} />
                  <path d={b.top} fill="none" stroke={PROJECT_COLORS[b.p]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                </g>
              ))}
            </g>
            <line data-edge x1={W - PAD.r} x2={W - PAD.r} y1={PAD.t} y2={y(0)} stroke="#34d399" strokeWidth={1.5} opacity={0} />
            {MONTHS.map((label, i) => (
              <text key={label} x={x(i)} y={H - 10} textAnchor={i === 0 ? "start" : i === 11 ? "end" : "middle"} className={`font-mono text-[12px] ${i === m ? "fill-white" : "fill-neutral-600"}`}>
                {label}
              </text>
            ))}
            <rect x={PAD.l} y={PAD.t} width={iw} height={ih} fill="transparent" onPointerMove={onMove} onPointerLeave={hideTip} />
          </svg>

          <p className="mt-4 min-h-[1.5rem] font-mono text-xs text-neutral-400" aria-live="polite">
            {NOTES[m] ? `→ ${NOTES[m]}` : "\u00a0"}
          </p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-neutral-400">
            {recap.projects.map((p, i) => (
              <span key={p.name} className="flex items-center gap-2 transition-opacity duration-500" style={{ opacity: dim(i) ? 0.35 : 1 }}>
                <i aria-hidden="true" className="block h-2.5 w-2.5 rounded-[3px]" style={{ background: PROJECT_COLORS[i] }} />
                {p.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
