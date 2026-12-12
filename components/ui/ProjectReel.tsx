"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { projectHref, projects } from "@/lib/projects";
import { useLazyGsap } from "@/lib/useLazyGsap";

/**
 * The work, on the first screen: every project's cover on a ribbon that
 * drifts slowly beneath the hero, tilted in perspective. Hovering pauses it
 * and lifts the cover under the pointer; each cover opens its project. The
 * ribbon also leans with the speed of the page's scroll, a small physical
 * touch that makes it feel like a strip of film being pulled.
 *
 * The drift is a CSS transform loop (two copies of the list, moved by -50%),
 * so it runs on the compositor. With reduced motion the ribbon stands still,
 * flat, and can be scrolled sideways by hand.
 */
export default function ProjectReel() {
  /*
   * The lean: scroll speed (ScrollTrigger's velocity, px/s) sets a skew of up
   * to 5deg, which eases back to flat when the scroll slows. A faster scroll
   * restarts the ease from the new angle; a slower one leaves it running.
   */
  const tiltRef = useRef<HTMLDivElement>(null);
  useLazyGsap(tiltRef, ({ gsap, ScrollTrigger }, tilt) => {
    const lean = { skew: 0 };
    const setSkew = gsap.quickSetter(tilt, "skewX", "deg");
    const clamp = gsap.utils.clamp(-5, 5);
    ScrollTrigger.create({
      trigger: tilt,
      start: "top bottom",
      end: "bottom top",
      onUpdate: (self) => {
        const skew = clamp(self.getVelocity() / -500);
        if (Math.abs(skew) <= Math.abs(lean.skew)) return;
        lean.skew = skew;
        gsap.to(lean, { skew: 0, duration: 0.8, ease: "power3.out", overwrite: true, onUpdate: () => setSkew(lean.skew) });
      },
    });
    return () => gsap.set(tilt, { clearProps: "transform" });
  });

  // The drift stops once the reel has scrolled away, so an endless animation
  // isn't restyled on every frame of the rest of the page.
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(([entry]) => root.toggleAttribute("data-offscreen", !entry.isIntersecting));
    io.observe(root);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={rootRef} className="reel relative w-full" aria-label="Selected projects">
      <div ref={tiltRef} className="reel-tilt">
        {/* Spacing sits on each item, not as a gap, so one copy is exactly half
            the track and the -50% loop has no seam. */}
        <ul className="reel-track flex w-max pb-8 pt-3">
          {[0, 1].map((copy) =>
            projects.map((p) => {
              const href = projectHref(p);
              const external = href.startsWith("http");
              return (
                <li key={`${copy}-${p.slug}`} aria-hidden={copy === 1 ? true : undefined} className="shrink-0 pr-4 md:pr-5">
                  <Link
                    href={href}
                    tabIndex={copy === 1 ? -1 : undefined}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="reel-card group relative block h-[128px] w-[205px] overflow-hidden rounded-2xl border border-white/10 bg-neutral-900 lg:h-[136px] lg:w-[218px]"
                  >
                    <Image
                      src={p.cover.src}
                      alt=""
                      fill
                      sizes="220px"
                      className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent"
                    />
                    <span className="absolute inset-x-3 bottom-2.5 text-left">
                      <span className="block font-mono text-[10px] uppercase tracking-widest text-emerald-400">
                        {p.type}
                      </span>
                      <span className="block truncate text-[13px] font-semibold text-white">{p.title}</span>
                    </span>
                  </Link>
                </li>
              );
            }),
          )}
        </ul>
      </div>

    </div>
  );
}
