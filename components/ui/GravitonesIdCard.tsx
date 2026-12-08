"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

const Lanyard = dynamic(() => import("@/components/bits/Lanyard"), { ssr: false });

const noop = () => () => {};
/**
 * The hanging card is for large screens with a capable device and motion
 * allowed. Everyone else, and the server HTML, gets `fallback`: the plain
 * photo, which is also what search engines read.
 */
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
 * A Gravitones ID card on a lanyard (React Bits' Lanyard): drag it, throw it,
 * flip it to read the back. three.js loads only once the card's slot nears
 * the screen, so the homepage's first load does not pay for it.
 */
export default function GravitonesIdCard({ fallback, className }: { fallback: ReactNode; className?: string }) {
  const ok = useSyncExternalStore(noop, capable, () => false);
  const slotRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const slot = slotRef.current;
    if (!ok || !slot) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(slot);
    return () => io.disconnect();
  }, [ok]);

  if (!ok) return <>{fallback}</>;

  return (
    <div ref={slotRef} className={className}>
      <p className="sr-only">
        Rasmiranjan Sahoo&apos;s Gravitones ID card: Software Development Engineer since October 2025. Drag the card to
        swing it.
      </p>
      {near && (
        <Lanyard
          frontImage="/id-card/front.webp"
          backImage="/id-card/back.webp"
          strapImage="/id-card/strap.webp"
          strapColor="#0b0d0c"
          cardColor="#0b0d0c"
          finish="glossy"
          metal="graphite"
          size={0.62}
          strapLength={0.45}
          cornerRadius={0.25}
          className="h-full w-full cursor-grab active:cursor-grabbing"
        />
      )}
    </div>
  );
}
