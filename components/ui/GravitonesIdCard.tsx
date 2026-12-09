"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useState, useSyncExternalStore } from "react";
import { onIntroDone } from "@/lib/intro";

const Lanyard = dynamic(() => import("@/components/bits/Lanyard"), { ssr: false });

const noop = () => () => {};
/** A capable device with motion allowed gets the hanging card; others the still picture. */
function capable() {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  return (
    window.matchMedia("(min-width: 1024px)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    (nav.hardwareConcurrency ?? 8) > 4 &&
    !nav.connection?.saveData
  );
}

/**
 * The Gravitones ID card in the hero, right of the name, lg screens and up
 * (below 1024px the parent hides it and shows a still picture instead). On a
 * capable device it hangs on a lanyard (React Bits' Lanyard): drag it, throw
 * it, flip it to read the back. three.js waits until the intro has lifted and the browser is
 * idle, so it never competes with the hero's first paint. Everyone else, and
 * the server HTML, sees the card's front as a still picture.
 */
export default function GravitonesIdCard({ className }: { className?: string }) {
  const ok = useSyncExternalStore(noop, capable, () => false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!ok) return;
    const hasIdle = "requestIdleCallback" in window;
    let handle = 0;
    const stop = onIntroDone(() => {
      handle = hasIdle
        ? window.requestIdleCallback(() => setReady(true), { timeout: 2000 })
        : window.setTimeout(() => setReady(true), 300);
    });
    return () => {
      stop();
      if (hasIdle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
    };
  }, [ok]);

  return (
    <div className={className}>
      <p className="sr-only">
        Rasmiranjan Sahoo&apos;s Gravitones ID card: Software Development Engineer since October 2025.
      </p>
      {ok ? (
        ready && (
          <Lanyard
            frontImage="/id-card/front.webp"
            backImage="/id-card/back.webp"
            strapImage="/id-card/strap.webp"
            strapColor="#0b0d0c"
            cardColor="#0b0d0c"
            finish="glossy"
            metal="graphite"
            size={0.72}
            strapLength={0.38}
            cornerRadius={0.25}
            className="h-full w-full cursor-grab active:cursor-grabbing"
          />
        )
      ) : (
        <div className="flex h-full items-center justify-center pt-16">
          <Image
            src="/id-card/front.webp"
            alt=""
            width={1024}
            height={1440}
            sizes="(min-width: 1024px) 22vw, 1px"
            className="w-[min(78%,300px)] rounded-[22px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,255,255,0.08)]"
          />
        </div>
      )}
    </div>
  );
}
