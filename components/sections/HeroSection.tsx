"use client";

import React, { useRef } from "react";
import { motion, useSpring, useMotionValue, useReducedMotion } from "framer-motion";
import GrainOverlay from "@/components/ui/GrainOverlay";
import HeroBackground from "@/components/ui/HeroBackground";
import { useLazyGsap } from "@/lib/useLazyGsap";
import { AVAILABILITY, STATS } from "@/lib/site";
import { ledByMe, projects } from "@/lib/projects";
import ProjectReel from "@/components/ui/ProjectReel";
import HangingIdCard from "@/components/ui/HangingIdCard";
import GravitonesIdCard from "@/components/ui/GravitonesIdCard";

/** Proof on the first screen, from the same sources the rest of the site uses. */
const heroStats = [
  { value: STATS.websites, label: "Websites & portals" },
  { value: STATS.apps, label: "Mobile apps" },
  {
    // Only the ones you led: Hike Cinema is Gravitones work but a frontend role.
    value: projects.filter((p) => p.engagement === "Gravitones" && ledByMe(p)).length,
    label: "Platforms led at Gravitones",
  },
];

const FIRST_NAME = "RASMIRANJAN".split("");
const LAST_NAME = "SAHOO".split("");

/** Stagger for the CSS entrance: sets the `--d` delay that `.hero-in` reads. */
const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

/** Genuinely magnetic — the button now follows the cursor within its bounds. */
const MagneticButton = ({
  children,
  href,
  primary = false,
  trackAs,
}: {
  children: React.ReactNode;
  href: string;
  primary?: boolean;
  /** Analytics event name; the label is "hero". */
  trackAs?: string;
}) => {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 200, damping: 18, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 200, damping: 18, mass: 0.4 });

  const onMove = (e: React.MouseEvent) => {
    if (reduce || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * 0.25);
    y.set((e.clientY - (r.top + r.height / 2)) * 0.35);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  const external = href.startsWith("http");

  return (
    <motion.a
      ref={ref}
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...(trackAs ? { "data-track": trackAs, "data-track-label": "hero" } : {})}
      onMouseMove={onMove}
      onMouseLeave={reset}
      style={{ x: sx, y: sy }}
      className="group relative block sm:inline-block"
    >
      <span
        className={`relative z-10 flex items-center justify-center px-4 py-3.5 text-xs font-medium tracking-[0.16em] uppercase transition-colors duration-300 sm:px-8 sm:py-4 sm:text-sm sm:tracking-widest ${
          primary
            ? "text-neutral-950 bg-white hover:bg-emerald-400"
            : "text-white border border-white/25 hover:border-white/60 hover:bg-white/5"
        }`}
      >
        {children}
      </span>
      {primary && (
        <span className="absolute inset-0 -z-10 bg-white/50 blur-lg opacity-0 group-hover:opacity-70 transition-opacity duration-500" />
      )}
    </motion.a>
  );
};

export default function HeroSection() {
  const containerRef = useRef<HTMLElement>(null);

  /*
   * Scroll-out, scrubbed from the hero's top leaving the screen to its bottom
   * leaving: the content sinks at a third of the scroll speed and shrinks,
   * the two name lines slide apart, and the light drifts and dims, so the
   * Works sheet (which overlaps the hero's foot) seems to ride up over it.
   * The hero's overflow-hidden clips whatever sinks below its edge.
   * Nothing moves under prefers-reduced-motion.
   */
  useLazyGsap(containerRef, ({ gsap }, hero) => {
    const q = (sel: string) => hero.querySelector(sel);
    gsap
      .timeline({
        // force3D: the scrubbed layers stay on the GPU for good (see ProjectStack).
        defaults: { ease: "none", force3D: true },
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true },
      })
      .to(q("[data-hero-content]"), { yPercent: 35, scale: 0.9 }, 0)
      .to(q("[data-hero-content]"), { opacity: 0, ease: "power1.in", duration: 0.65 }, 0)
      .to(q('[data-hero-line="first"]'), { xPercent: -14 }, 0)
      .to(q('[data-hero-line="last"]'), { xPercent: 14 }, 0)
      .to(q("[data-hero-id]"), { opacity: 0, ease: "power1.in", duration: 0.65 }, 0)
      .to(q("[data-hero-bg]"), { yPercent: 30, opacity: 0.35 }, 0)
      .to(q("[data-hero-reel]"), { yPercent: 40, opacity: 0.3 }, 0);
  });

  return (
    <section
      ref={containerRef}
      id="home"
      // pb: the Works sheet overlaps the hero's foot by -mt-10 / md:-mt-14.
      // isolate: keeps the z-30 layers inside the hero, under that sheet.
      className="group relative isolate min-h-[100svh] pt-20 md:pt-24 pb-12 md:pb-16 w-full flex flex-col overflow-hidden bg-neutral-950 text-white selection:bg-white/30"
    >
      {/* Light grain: on the near-black around the rays, more read as grey dust. */}
      <GrainOverlay opacity="opacity-[0.07]" />
      <HeroBackground />

      {/* lg and up: two columns inside the header's max-w-7xl container,
          the copy left-aligned on the left and the ID card on the right, so
          both line up with the logo and the Resume button above them. */}
      <div className="relative z-30 flex w-full flex-1 items-center justify-center lg:mx-auto lg:max-w-7xl lg:justify-start lg:px-6">
      <div
        data-hero-content=""
        className="relative w-full px-6 text-left max-w-7xl mx-auto flex flex-col items-start gap-5 md:gap-6 lg:mx-0 lg:w-[calc(100%-min(34vw,32rem)-2rem)] lg:max-w-none lg:px-0"
      >
        {/* The entrance is CSS (`hero-in` & co. in globals.css), not JS: the
            hero is in the HTML and visible without waiting for React, and it
            plays as the intro curtain lifts instead of hidden beneath it. */}
        {/* Below lg: a top row, the status and role on the left and the ID
            card hanging on the right from a strap under the header (tap to
            flip it). From lg the row is just the status pill; the 3D card
            hangs in its own column. */}
        <div className="flex w-full items-start justify-between gap-4 lg:block lg:w-auto">
        <div className="flex min-w-0 flex-col items-start gap-3 pt-[4.5rem] sm:pt-24 lg:block lg:pt-0">
        <div
          style={delay(0)}
          className="hero-in inline-flex items-center gap-2 sm:gap-3 rounded-full border border-white/10 bg-white/5 px-3 sm:px-4 py-2 md:backdrop-blur-xl shadow-2xl hover:border-emerald-500/30 transition-colors duration-500"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-[10px] font-mono text-neutral-300 tracking-[0.12em] sm:tracking-[0.2em] uppercase">
            {AVAILABILITY.status}
          </span>
        </div>
        <p
          style={delay(80)}
          className="hero-in pl-1 font-mono text-[10px] uppercase leading-relaxed tracking-[0.16em] text-neutral-400 sm:text-xs lg:hidden"
        >
          Software Development Engineer
          <br />
          <span className="text-emerald-400">@ Gravitones</span>
        </p>
        </div>
        <HangingIdCard className="hero-in mt-[4.5rem] w-[clamp(84px,24vw,112px)] shrink-0 sm:mt-24 sm:w-32 md:w-40 lg:hidden" />
        </div>

        {/*
          The only <h1> on the page. It previously read just "RASMIRANJAN
          SAHOO", which nobody searches for. The display name is unchanged
          visually; the screen-reader/crawler text now carries the capability
          keywords too.
        */}
        <div className="relative">
          <h1 className="text-[12vw] sm:text-[11vw] lg:text-[min(7.2vw,5.6rem)] leading-[0.85] font-black tracking-tighter">
            <span className="sr-only">
              Rasmiranjan Sahoo — Full-Stack and React Native Developer
            </span>
            {/* Letter by letter. The gradient sits on each letter, not the
                word: background-clip:text does not reach transformed
                children. A top-to-bottom gradient looks identical either way. */}
            {/* nowrap: separate inline-block letters are each a line-break
                opportunity, and on a phone the name broke as "RASMIRANJA / N". */}
            <span aria-hidden="true" data-hero-line="first" className="block whitespace-nowrap">
              {FIRST_NAME.map((ch, i) => (
                <span
                  key={i}
                  style={{ "--i": i } as React.CSSProperties}
                  className="hero-letter text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-neutral-400"
                >
                  {ch}
                </span>
              ))}
            </span>
            {/* Solid letters lit from above, as if by the rays behind them:
                mint at the top, fading into the dark at the foot. It was a
                hairline outline, faint on phones, and on this variable font a
                text stroke also drew each glyph's overlapping inner contours
                (the box inside the H). Each letter lifts toward the cursor. */}
            <span
              aria-hidden="true"
              data-hero-line="last"
              className="hero-last block mt-2 whitespace-nowrap cursor-default"
            >
              {LAST_NAME.map((ch, i) => (
                <span
                  key={i}
                  style={{ "--i": i } as React.CSSProperties}
                  className="hero-spread hero-lit text-transparent bg-clip-text bg-gradient-to-b from-emerald-100 via-emerald-400 to-emerald-900/25"
                >
                  {ch}
                </span>
              ))}
            </span>
          </h1>

          <div
            aria-hidden="true"
            className="absolute -left-12 top-1/2 -translate-y-1/2 hidden xl:block opacity-20 group-hover:opacity-40 transition-opacity duration-1000"
          >
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
              <circle cx="20" cy="20" r="19" stroke="white" strokeWidth="0.5" strokeDasharray="4 4" />
            </svg>
          </div>
          <div
            aria-hidden="true"
            className="absolute -right-12 bottom-0 hidden xl:block opacity-20 group-hover:opacity-40 transition-opacity duration-1000 delay-300"
          >
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
              <rect x="0.5" y="0.5" width="39" height="39" stroke="white" strokeWidth="0.5" strokeDasharray="4 4" />
            </svg>
          </div>
        </div>

        {/* Leads with a concrete, checkable claim — the kind of sentence an
            answer engine can cite — instead of "engineering digital excellence". */}
        <p
          style={delay(700)}
          className="hero-in text-base md:text-xl font-light text-neutral-300 max-w-3xl lg:max-w-[40rem] leading-relaxed mt-1"
        >
          {/* The counts live in the stats row below, so they are not said twice.
              Job-first: the studio stays in About and the footer, not here. */}
          Full-stack and React Native developer — marketplaces, bus booking, food delivery, EdTech
          and creator platforms, built with{" "}
          <span className="text-emerald-400 font-medium">Next.js</span>,{" "}
          <span className="text-emerald-400 font-medium">React Native</span> and{" "}
          <span className="text-emerald-400 font-medium">Node.js</span>. Looking for my next
          full-time role.
        </p>

        <div
          style={delay(820)}
          className="hero-in grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto sm:gap-6"
        >
          <MagneticButton href="#works" primary>
            <span className="sm:hidden">Case Studies</span>
            <span className="hidden sm:inline">View Case Studies</span>
          </MagneticButton>
          {/* The résumé is in the header; this goes to the contact form. */}
          <MagneticButton href="#contact" trackAs="hire_click">
            Hire Me
          </MagneticButton>
        </div>

        {/* The numbers that used to wait deep in About. */}
        <dl
          style={delay(940)}
          className="hero-in grid w-full grid-cols-3 divide-x divide-white/10 rounded-2xl sm:w-auto border border-white/10 bg-white/[0.03]"
        >
          {heroStats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse px-3 py-3 sm:px-7">
              <dt className="mt-1 font-mono text-[10px] uppercase leading-snug tracking-wider text-neutral-400 sm:tracking-widest">
                {s.label}
              </dt>
              <dd className="text-2xl font-bold tabular-nums text-white md:text-3xl">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* The Gravitones ID card, the right column, lg and up. It starts just
          under the fixed header (-top-6), so the strap's wordmark shows, and
          ends at this row's foot; the reel's lg:mt-12 keeps it clear of the card. Above
          the copy (z-40) so it can be dragged. The light in HeroBackground
          points at it. */}
      <div
        data-hero-id=""
        style={delay(900)}
        className="hero-in absolute -top-6 bottom-0 right-6 z-40 hidden w-[min(34vw,32rem)] lg:block"
      >
        <GravitonesIdCard className="h-full w-full" />
      </div>
      </div>

      {/* The work itself, on the first screen. */}
      <div data-hero-reel="" style={delay(1080)} className="hero-in relative z-30 mt-2 w-full md:mt-4 lg:mt-12">
        <ProjectReel />
      </div>

      <style jsx global>{`
        .hero-last {
          letter-spacing: 0.02em;
          filter: drop-shadow(0 0 36px rgba(16, 185, 129, 0.28));
        }
        /* The translate property, not transform: the entrance animation holds transform. */
        .hero-lit {
          transition:
            translate 0.5s cubic-bezier(0.16, 1, 0.3, 1),
            filter 0.5s;
        }
        .hero-lit:hover {
          translate: 0 -0.06em;
          filter: brightness(1.3);
        }
      `}</style>
    </section>
  );
}
