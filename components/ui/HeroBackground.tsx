"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { onIntroDone } from "@/lib/intro";

const LightRays = dynamic(() => import("@/components/bits/LightRays"), { ssr: false });

/**
 * The hero's background: emerald light rays falling from above the name
 * (components/bits/LightRays), leaning toward the cursor on a mouse and
 * swaying slowly on touch screens. The light sits on the name and fades out
 * before the copy, so the text keeps its contrast.
 *
 * A CSS cone of the same light paints with the HTML and stays as the fallback
 * (no WebGL, or before the rays arrive). The WebGL rays mount once the
 * first-visit intro curtain has lifted and the browser is idle, so they never
 * compete with first paint, and fade in over the cone. Above both: a faint
 * glow along the foot for the project reel to sit on, and a vignette that
 * keeps the edges dark.
 */
export default function HeroBackground() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Safari has no requestIdleCallback.
    const hasIdle = "requestIdleCallback" in window;
    let handle = 0;
    const stopWaiting = onIntroDone(() => {
      handle = hasIdle
        ? window.requestIdleCallback(() => setMounted(true), { timeout: 1500 })
        : window.setTimeout(() => setMounted(true), 200);
    });
    return () => {
      stopWaiting();
      if (hasIdle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
    };
  }, []);

  return (
    <div aria-hidden="true" data-hero-bg="" className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-neutral-950">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_45%_70%_at_50%_-12%,rgba(52,211,153,0.2),rgba(16,185,129,0.06)_45%,transparent_75%)]" />
      {mounted && <LightRays color="#34d399" background="#0a0a0a" speed={0.8} spread={0.5} length={0.9} intensity={0.95} mouseInfluence={0.18} quality={0.6} dpr={1} />}
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(ellipse_60%_55%_at_50%_100%,rgba(16,185,129,0.1),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_85%_75%_at_50%_40%,transparent_55%,rgba(0,0,0,0.55))]" />
    </div>
  );
}
