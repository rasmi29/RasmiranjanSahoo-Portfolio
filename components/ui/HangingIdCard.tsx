"use client";

import Image from "next/image";
import { useState } from "react";

/* The 3D card's corner radius as a share of its width / height. */
const FACE = "absolute inset-0 overflow-hidden rounded-[6.4%/4.6%] [backface-visibility:hidden]";

/**
 * The Gravitones ID card for phones and tablets (the hero hides it from lg,
 * where the 3D lanyard card takes over). It hangs on a strap that runs up
 * under the header and sways a little; tap it to flip to the back.
 *
 * All CSS: the sway animates only `transform`, so it stays on the
 * compositor, and it stops with reduced motion (the device setting or the
 * site's switch, <html data-motion="reduce">).
 */
export default function HangingIdCard({ className = "" }: { className?: string }) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className={className}>
      <style>{`
        @keyframes id-sway { 0%, 100% { transform: rotate(-2.2deg); } 50% { transform: rotate(2.2deg); } }
        .id-sway { transform-origin: 50% -7rem; animation: id-sway 5.5s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .id-sway { animation: none; } }
        html[data-motion="reduce"] .id-sway { animation: none; }
      `}</style>
      <div className="id-sway relative">
        {/* The strap, running up under the fixed header. */}
        <span
          aria-hidden="true"
          className="absolute bottom-[96%] left-1/2 flex h-40 w-[14%] -translate-x-1/2 items-end justify-center overflow-hidden bg-[#0b0d0c] pb-3 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]"
        >
          <span className="text-[8px] font-black uppercase tracking-[0.12em] text-white [writing-mode:vertical-rl] sm:text-[10px]">
            Gravitones
          </span>
        </span>
        {/* Its clip. */}
        <span
          aria-hidden="true"
          className="absolute -top-[3%] left-1/2 z-10 h-[5%] w-[17%] -translate-x-1/2 rounded-[3px] bg-[#16191b] ring-1 ring-white/10"
        />

        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          aria-pressed={flipped}
          aria-label={
            flipped
              ? "Rasmiranjan Sahoo's Gravitones ID card, back: the platforms he led. Tap to see the front."
              : "Rasmiranjan Sahoo's Gravitones ID card: Software Development Engineer, MERN and React Native. Tap to flip it."
          }
          className="block w-full cursor-pointer rounded-[6.4%/4.6%] [perspective:900px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400"
        >
          <span
            className="relative block aspect-[1024/1440] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] [transform-style:preserve-3d]"
            style={{ transform: flipped ? "rotateY(180deg)" : "none" }}
          >
            <span className={`${FACE} shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.08)]`}>
              <Image
                src="/id-card/front.webp"
                alt=""
                fill
                sizes="(min-width: 768px) 160px, (min-width: 640px) 128px, 27vw"
                className="object-cover"
              />
              {/* The slot the clip goes through. */}
              <span className="absolute left-1/2 top-[4.2%] h-[3.1%] w-[21%] -translate-x-1/2 rounded-full bg-black/85" />
            </span>
            <span className={`${FACE} [transform:rotateY(180deg)] shadow-[0_0_0_1px_rgba(255,255,255,0.08)]`}>
              <Image
                src="/id-card/back.webp"
                alt=""
                fill
                sizes="(min-width: 768px) 160px, (min-width: 640px) 128px, 27vw"
                className="object-cover"
              />
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}
