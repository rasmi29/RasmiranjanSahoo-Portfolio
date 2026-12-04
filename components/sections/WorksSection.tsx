"use client";

import React, { useRef } from "react";
import Link from "next/link";
import GrainOverlay from "@/components/ui/GrainOverlay";
import RevealHeading from "@/components/ui/RevealHeading";
import Eyebrow from "@/components/ui/Eyebrow";
import SwipeDots, { useSnapIndex } from "@/components/ui/SwipeDots";
import { ProjectCard } from "@/components/work/ProjectCards";
import ProjectStack, { stackCardScrollTop, stackSlotId } from "@/components/work/ProjectStack";
import { scrollToTarget } from "@/lib/smoothScroll";
import { ledByMe, projects } from "@/lib/projects";
import { AUTHOR, STUDIO } from "@/lib/site";
import Reveal from "@/components/ui/Reveal";

const atGravitones = projects.filter((p) => p.engagement === "Gravitones");
const ledAtGravitones = atGravitones.filter(ledByMe).length;
/* The rest of the Gravitones work, e.g. Hike Cinema, where the role is frontend. */
const frontendAtGravitones = atGravitones.length - ledAtGravitones;
const freelance = projects.filter((p) => p.engagement === "Freelance").length;
const personal = projects.filter((p) => p.engagement === "Personal").length;

/*
 * The platforms you led pile up as big cards; everything else sits below.
 * The old category filter is gone: nine projects in six categories left most
 * filters showing one or two cards. /works still lists every project.
 */
const stacked = projects.filter(ledByMe);
const more = projects.filter((p) => !ledByMe(p));

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The five led platforms as a numbered index beside the heading (large
 * screens, where that space was empty). Each entry jumps to its card in the
 * stack below, at the point where that card has just pinned on top, then
 * moves focus to the card's link. Plain #anchors without JavaScript.
 */
function StackIndex() {
  const jump = (e: React.MouseEvent<HTMLAnchorElement>, slug: string, i: number) => {
    const slot = document.getElementById(stackSlotId(slug));
    const list = slot?.parentElement;
    if (!slot || !list) return;
    // Keep SmoothScroll's #hash handler from scrolling to the stuck card's box.
    e.preventDefault();
    e.stopPropagation();
    scrollToTarget(stackCardScrollTop(list, i));
    slot.querySelector<HTMLElement>("a")?.focus({ preventScroll: true });
  };
  return (
    <nav aria-labelledby="stack-index-label" className="hidden lg:col-span-5 lg:block">
      <p id="stack-index-label" className="mb-4 font-mono text-[11px] uppercase tracking-widest text-neutral-500">
        Lead developer on
      </p>
      <Reveal as="ol" items stagger={0.06} y={16} className="border-t border-white/10">
        {stacked.map((p, i) => (
          <li key={p.slug}>
            <a
              href={`#${stackSlotId(p.slug)}`}
              onClick={(e) => jump(e, p.slug, i)}
              className="group/index flex items-center gap-4 border-b border-white/10 px-2 py-3.5 transition-colors hover:bg-white/[0.03] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-400"
            >
              <span className="font-mono text-xs text-neutral-500">{pad(i + 1)}</span>
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full transition-transform duration-300 group-hover/index:scale-150"
                style={{ backgroundColor: p.accent ?? "#34d399" }}
              />
              <span className="flex-1 text-lg font-medium tracking-tight text-neutral-200 transition-colors group-hover/index:text-white">
                {p.title}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-widest text-neutral-500">{p.type}</span>
              <span aria-hidden="true" className="text-neutral-600 transition-[color,translate] duration-300 group-hover/index:translate-y-0.5 group-hover/index:text-white">
                ↓
              </span>
            </a>
          </li>
        ))}
      </Reveal>
    </nav>
  );
}

export default function WorksSection() {
  const rowRef = useRef<HTMLDivElement>(null);
  const activeCard = useSnapIndex(rowRef, more.length);

  return (
    /* A sheet that rides up over the hero (see HeroSection's scroll-out).
       overflow-clip, not hidden: hidden would make this a scroll container
       and the stacked cards would never pin. */
    <section
      id="works"
      aria-labelledby="works-heading"
      className="relative z-10 -mt-10 overflow-clip rounded-t-[2.5rem] border-t border-white/10 bg-black py-20 text-white shadow-[0_-40px_80px_-30px_rgba(0,0,0,0.9)] md:-mt-14 md:rounded-t-[3.5rem] md:py-32"
    >
      <GrainOverlay />

      <div className="relative z-10 mx-auto max-w-7xl px-6">
        <div className="mb-10 md:mb-16 lg:grid lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-7">
            <Eyebrow>01 / PORTFOLIO</Eyebrow>
            <RevealHeading
              id="works-heading"
              className="text-5xl font-bold tracking-tighter text-white md:text-7xl"
              lines={[{ text: "Selected" }, { text: "Works.", className: "text-neutral-500" }]}
            />
            <Reveal as="p" className="mt-6 max-w-xl text-lg font-light leading-relaxed text-neutral-300">
              {projects.length} products from the last year — {ledAtGravitones} as lead developer at Gravitones,{" "}
              {frontendAtGravitones > 0 && <>{frontendAtGravitones} as frontend developer there, </>}
              {freelance} for my own {freelance === 1 ? "client" : "clients"} and {personal} personal{" "}
              {personal === 1 ? "build" : "builds"}. Every card says which.
            </Reveal>
          </div>
          <StackIndex />
        </div>

        <ProjectStack projects={stacked} />

        <div className="mt-20 mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 md:mt-32 md:mb-10">
          <h3 className="text-2xl font-bold tracking-tighter text-white md:text-4xl">More work</h3>
          <p className="font-mono text-xs uppercase tracking-widest text-neutral-500">Frontend, freelance &amp; personal</p>
        </div>
        {/* Phones: a row to swipe through (cards peek in from the right);
            from md up, the grid. */}
        <div
          ref={rowRef}
          className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:gap-8 md:overflow-visible md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden"
        >
          {more.map((project, i) => (
            <ProjectCard key={project.slug} project={project} index={i} />
          ))}
        </div>
        <SwipeDots count={more.length} active={activeCard} />

        <div className="mt-16 flex flex-col items-center justify-center gap-8 border-t border-white/10 pt-12 sm:flex-row md:mt-24 md:pt-16">
          <Link
            href="/works"
            className="group flex items-center gap-4 text-xl font-light text-neutral-300 transition-colors hover:text-white"
          >
            <span>All case studies</span>
            <span className="block h-px w-12 bg-neutral-600 transition-all duration-300 group-hover:w-24 group-hover:bg-white" />
          </Link>
          <a
            href={`${STUDIO.url}/work`}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-4 text-xl font-light text-neutral-300 transition-colors hover:text-white"
          >
            <span>Full write-ups at Rathaworks ↗</span>
            <span className="block h-px w-12 bg-neutral-600 transition-all duration-300 group-hover:w-24 group-hover:bg-white" />
          </a>
          <a
            href={AUTHOR.github}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-4 text-xl font-light text-neutral-300 transition-colors hover:text-white"
          >
            <span>More on GitHub</span>
            <span className="block h-px w-12 bg-neutral-600 transition-all duration-300 group-hover:w-24 group-hover:bg-white" />
          </a>
        </div>
      </div>
    </section>
  );
}
