"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { onIntroDone } from "@/lib/intro";
import { whenSetupsSettled } from "@/lib/setupQueue";

const LightRays = dynamic(() => import("@/components/bits/LightRays"), { ssr: false });

/* lg and up, where the hero shows the ID card (components/ui/GravitonesIdCard):
   the light falls from the top-right corner onto the card instead of the name. */
const WIDE = "(min-width: 1024px)";
const subscribeWide = (onChange: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};
const isWide = () => window.matchMedia(WIDE).matches;
const CORNER = [0.97, -0.12] as const;
const PHOTO = [0.78, 0.5] as const;

/**
 * The hero's background: emerald light rays falling from above the name
 * (components/bits/LightRays), leaning toward the cursor on a mouse and
 * swaying slowly on touch screens. The light sits on the name and fades out
 * before the copy, so the text keeps its contrast.
 *
 * A CSS cone of the same light paints with the HTML and stays as the fallback
 * (no WebGL, or before the rays arrive). The WebGL rays mount once the
 * first-visit intro curtain has lifted, the page's animation setups have run
 * (lib/setupQueue.ts) and the browser is idle, so they never compete with
 * first paint or a first scroll, and fade in over the cone. Above both: a faint
 * glow along the foot for the project reel to sit on, and a vignette that
 * keeps the edges dark.
 */
export default function HeroBackground() {
  const [mounted, setMounted] = useState(false);
  const wide = useSyncExternalStore(subscribeWide, isWide, () => false);

  useEffect(() => {
    // Safari has no requestIdleCallback.
    const hasIdle = "requestIdleCallback" in window;
    let handle = 0;
    let alive = true;
    const stopWaiting = onIntroDone(() => {
      whenSetupsSettled().then(() => {
        if (!alive) return;
        handle = hasIdle
          ? window.requestIdleCallback(() => setMounted(true), { timeout: 1500 })
          : window.setTimeout(() => setMounted(true), 200);
      });
    });
    return () => {
      alive = false;
      stopWaiting();
      if (hasIdle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
    };
  }, []);

  return (
    <div aria-hidden="true" data-hero-bg="" className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-neutral-950">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_45%_70%_at_50%_-12%,rgba(52,211,153,0.2),rgba(16,185,129,0.06)_45%,transparent_75%)] lg:bg-[radial-gradient(ellipse_40%_75%_at_92%_-10%,rgba(52,211,153,0.22),rgba(16,185,129,0.07)_45%,transparent_75%)]" />
      {mounted && <LightRays color="#34d399" background="#0a0a0a" speed={0.8} spread={wide ? 0.6 : 0.5} length={wide ? 1 : 0.9} intensity={0.95} mouseInfluence={0.18} quality={0.6} dpr={1} {...(wide ? { origin: CORNER, target: PHOTO } : {})} />}
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(ellipse_60%_55%_at_50%_100%,rgba(16,185,129,0.1),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_85%_75%_at_50%_40%,transparent_55%,rgba(0,0,0,0.55))]" />
    </div>
  );
}
