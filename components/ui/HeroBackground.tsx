"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const DarkVeil = dynamic(() => import("@/components/bits/DarkVeil"), { ssr: false });

/**
 * The hero's background: React Bits' Dark Veil, tinted emerald.
 *
 * A CSS glow paints with the HTML and stays as the fallback (no WebGL, or
 * before the veil arrives). The WebGL veil mounts once the first-visit intro
 * curtain has lifted and the browser is idle, so it never competes with first
 * paint, and it fades in over the glow as it starts. Dark Veil pauses itself
 * off-screen and in background tabs, and draws one still frame under
 * prefers-reduced-motion.
 */
export default function HeroBackground() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    // Safari has no requestIdleCallback.
    const hasIdle = "requestIdleCallback" in window;
    let handle = 0;
    const mount = () => {
      handle = hasIdle
        ? window.requestIdleCallback(() => setMounted(true), { timeout: 1500 })
        : window.setTimeout(() => setMounted(true), 200);
    };
    const cancel = () => (hasIdle ? window.cancelIdleCallback(handle) : window.clearTimeout(handle));

    // data-intro is "play" while the first-visit loader covers the page.
    if (root.dataset.intro !== "play") {
      mount();
      return cancel;
    }
    const observer = new MutationObserver(() => {
      if (root.dataset.intro === "play") return;
      observer.disconnect();
      mount();
    });
    observer.observe(root, { attributes: true, attributeFilter: ["data-intro"] });
    return () => {
      observer.disconnect();
      cancel();
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-neutral-950">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_25%_45%,rgba(16,185,129,0.16),transparent_70%)]" />
      {/* dpr 1 and a lower field resolution: the veil is soft light with no
          fine detail, so on 2–3× screens it looks the same and draws a
          quarter of the pixels or fewer. */}
      {mounted && (
        <DarkVeil
          color="#10b981"
          speed={0.4}
          glow={0.35}
          grain={0.04}
          brightness={0.85}
          dpr={1}
          quality={0.4}
        />
      )}
    </div>
  );
}
