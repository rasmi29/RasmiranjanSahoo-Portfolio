"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { LanyardFrame } from "@/components/bits/Lanyard";
import { onIntroDone } from "@/lib/intro";

const Lanyard = dynamic(() => import("@/components/bits/Lanyard"), { ssr: false });

const noop = () => () => {};
/**
 * A capable device with a mouse and motion allowed gets the hanging card;
 * others the still picture. A mouse, because the card's canvas lets the
 * pointer through until it is over the card, which needs hover to know.
 */
function capable() {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  return (
    window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    (nav.hardwareConcurrency ?? 8) > 4 &&
    !nav.connection?.saveData
  );
}

const sameFrame = (a: LanyardFrame | null, b: LanyardFrame) =>
  !!a && a.x === b.x && a.top === b.top && a.height === b.height;

/**
 * The Gravitones ID card in the hero, right of the name, lg screens and up
 * (below 1024px the parent hides it and shows a still picture instead). On a
 * capable device it hangs on a lanyard (React Bits' Lanyard): drag it, throw
 * it, flip it to read the back. three.js waits until the intro has lifted and
 * the browser is idle, so it never competes with the hero's first paint.
 * Everyone else, and the server HTML, sees the card's front as a still picture.
 *
 * The card's canvas is not drawn in this slot but in a layer on <body> that
 * spans the page from the top to half a screen below the hero, above the page
 * content (z-45, under the z-50 header), and above the header too while the
 * card is being dragged, so it shows wherever it is dragged. The slot only
 * says where the card hangs. The layer lets clicks through except on the card.
 */
export default function GravitonesIdCard({ className }: { className?: string }) {
  const ok = useSyncExternalStore(noop, capable, () => false);
  const [ready, setReady] = useState(false);
  const slotRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<LanyardFrame | null>(null);
  const [layerHeight, setLayerHeight] = useState(0);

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

  // Where the slot is on the page, in document pixels (the layer starts at the
  // document's top-left). Measured again when the hero resizes or an entrance
  // animation (which moves the slot) ends.
  useEffect(() => {
    const slot = slotRef.current;
    if (!ok || !ready || !slot) return;
    const hero = slot.closest("section") ?? slot.parentElement ?? slot;
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = slot.getBoundingClientRect();
        const next = {
          x: Math.round(r.left + window.scrollX + r.width / 2),
          top: Math.round(r.top + window.scrollY),
          height: Math.round(r.height),
        };
        setFrame((prev) => (sameFrame(prev, next) ? prev : next));
        setLayerHeight(Math.round(hero.getBoundingClientRect().bottom + window.scrollY + window.innerHeight / 2));
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(slot);
    ro.observe(hero);
    window.addEventListener("resize", measure);
    document.addEventListener("animationend", measure);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", measure);
      document.removeEventListener("animationend", measure);
    };
  }, [ok, ready]);

  return (
    <div ref={slotRef} className={className}>
      <p className="sr-only">
        Rasmiranjan Sahoo&apos;s Gravitones ID card: Software Development Engineer since October 2025.
      </p>
      {ok
        ? ready &&
          frame &&
          createPortal(
            <div
              ref={layerRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-[45]"
              style={{ height: layerHeight }}
            >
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
                frame={frame}
                passThrough
                onGrabChange={(grabbing) => {
                  if (layerRef.current) layerRef.current.style.zIndex = grabbing ? "70" : "";
                }}
                className="h-full w-full"
              />
            </div>,
            document.body,
          )
        : (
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
