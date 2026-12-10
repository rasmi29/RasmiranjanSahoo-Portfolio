"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { LanyardFrame } from "@/components/bits/Lanyard";
import { onIntroDone } from "@/lib/intro";

const Lanyard = dynamic(() => import("@/components/bits/Lanyard"), { ssr: false });

/* Where the card hangs in its slot. The 3D card (below) and the still one
   share these, so swapping one for the other does not move it. */
const SIZE = 0.72; // card height / slot height
const STRAP = 0.38; // Lanyard strapLength: the card's top sits at mix(0.12, 0.42, STRAP) of the slot
const CARD_TOP = 0.12 + (0.42 - 0.12) * STRAP;
const CARD_ASPECT = 1.6 / 2.25; // Lanyard's portrait card, width / height
/* The 3D card's top edge sits a little under its hang point (measured). */
const STILL_TOP = CARD_TOP + 0.017;

/* The hero's entrance (`hero-in`) runs up to about 2.1 s after the intro. */
const AFTER_ENTRANCE_MS = 2200;
/* Start only once scrolling has paused this long. */
const SCROLL_QUIET_MS = 400;

const cn = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");

const noop = () => () => {};
/**
 * A capable device with a mouse and motion allowed gets the hanging card;
 * others keep the still one. A mouse, because the card's canvas lets the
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

/** The card as a still picture on a strap, in the 3D card's exact spot. */
function StillCard({ hidden }: { hidden: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 transition-opacity duration-700",
        hidden && "opacity-0",
      )}
      style={{ aspectRatio: SIZE * CARD_ASPECT }}
    >
      <div
        className="absolute left-1/2 top-0 flex w-[13%] -translate-x-1/2 items-end justify-center overflow-hidden bg-[#0b0d0c] pb-2"
        style={{ height: `${(STILL_TOP - 0.045) * 100}%` }}
      >
        <span className="font-black uppercase tracking-[0.12em] text-white [font-size:clamp(9px,0.9vw,14px)] [writing-mode:vertical-rl]">
          Gravitones
        </span>
      </div>
      {/* The strap's clip. */}
      <div
        className="absolute left-1/2 w-[15%] -translate-x-1/2 rounded-[3px] bg-[#16191b] ring-1 ring-white/10"
        style={{ top: `${(STILL_TOP - 0.05) * 100}%`, height: "3.5%" }}
      />
      <div
        className="absolute left-0 w-full overflow-hidden rounded-[6.4%/4.6%] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,255,255,0.08)]"
        style={{ top: `${STILL_TOP * 100}%`, height: `${SIZE * 100}%` }}
      >
        <Image
          src="/id-card/front.webp"
          alt=""
          fill
          sizes="(min-width: 1024px) 30vw, 1px"
          className="object-cover"
        />
        <span className="absolute left-1/2 top-[4.2%] h-[3.1%] w-[21%] -translate-x-1/2 rounded-full bg-black/85" />
      </div>
    </div>
  );
}

/**
 * The Gravitones ID card in the hero, right of the name, lg screens and up
 * (below 1024px the parent hides it and shows a still picture instead).
 *
 * Everyone first sees the card as a still picture on a strap. On a capable
 * device it then becomes React Bits' Lanyard: drag it, throw it, flip it to
 * read the back. three.js starts only after the hero's entrance has played,
 * scrolling has paused and the browser is idle, and the Lanyard draws its
 * first frame only once its shaders and lighting are ready, so starting it
 * does not stutter the page. Then the two cross-fade.
 *
 * The 3D card's canvas is not drawn in this slot but in a layer on <body>
 * that spans the page from the top to half a screen below the hero, above the
 * page content (z-45, under the z-50 header), and above the header too while
 * the card is being dragged, so it shows wherever it is dragged. The layer
 * lets clicks through except on the card.
 */
export default function GravitonesIdCard({ className }: { className?: string }) {
  const ok = useSyncExternalStore(noop, capable, () => false);
  const [start, setStart] = useState(false);
  const [live, setLive] = useState(false);
  const slotRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<LanyardFrame | null>(null);
  const [layerHeight, setLayerHeight] = useState(0);

  // Start after the entrance, in a scroll pause, when the browser is idle.
  useEffect(() => {
    if (!ok) return;
    const hasIdle = "requestIdleCallback" in window;
    let timer = 0;
    let idle = 0;
    let lastScroll = 0;
    const onScroll = () => {
      lastScroll = performance.now();
    };
    const whenQuiet = () => {
      const since = performance.now() - lastScroll;
      if (since < SCROLL_QUIET_MS) {
        timer = window.setTimeout(whenQuiet, SCROLL_QUIET_MS - since + 20);
        return;
      }
      idle = hasIdle
        ? window.requestIdleCallback(() => setStart(true), { timeout: 2000 })
        : window.setTimeout(() => setStart(true), 50);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const stop = onIntroDone(() => {
      timer = window.setTimeout(whenQuiet, AFTER_ENTRANCE_MS);
    });
    return () => {
      stop();
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
      if (hasIdle) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, [ok]);

  // Where the slot is on the page, in document pixels (the layer starts at the
  // document's top-left). Measured again when the hero resizes or an entrance
  // animation (which moves the slot) ends.
  useEffect(() => {
    const slot = slotRef.current;
    if (!ok || !start || !slot) return;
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
  }, [ok, start]);

  return (
    <div ref={slotRef} className={cn("relative", className)}>
      <p className="sr-only">
        Rasmiranjan Sahoo&apos;s Gravitones ID card: Software Development Engineer, MERN and React Native.
      </p>
      <StillCard hidden={live} />
      {ok &&
        start &&
        frame &&
        createPortal(
          <div
            ref={layerRef}
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-x-0 top-0 z-[45] transition-opacity duration-700",
              !live && "opacity-0",
            )}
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
              size={SIZE}
              strapLength={STRAP}
              cornerRadius={0.25}
              frame={frame}
              passThrough
              // Still at rest: with a breeze it would redraw the page-wide
              // canvas every frame for good. It still swings when dragged.
              breeze={0}
              intro={false}
              maxPixelRatio={1.5}
              onReady={() => setLive(true)}
              onGrabChange={(grabbing) => {
                if (layerRef.current) layerRef.current.style.zIndex = grabbing ? "70" : "";
              }}
              className="h-full w-full"
            />
          </div>,
          document.body,
        )}
    </div>
  );
}
