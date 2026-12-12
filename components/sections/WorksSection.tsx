"use client";

import React, { useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import GrainOverlay from "@/components/ui/GrainOverlay";
import RevealHeading from "@/components/ui/RevealHeading";
import Eyebrow from "@/components/ui/Eyebrow";
import SwipeDots, { useSnapIndex } from "@/components/ui/SwipeDots";
import { ProjectCard } from "@/components/work/ProjectCards";
import ProjectStack, { stackCardScrollTop, stackSlotId } from "@/components/work/ProjectStack";
import ShowcaseGallery from "@/components/work/ShowcaseGallery";
import { scrollToTarget } from "@/lib/smoothScroll";
import { projects } from "@/lib/projects";
import { showcase } from "@/lib/showcase";
import { AUTHOR, STUDIO } from "@/lib/site";
import Reveal from "@/components/ui/Reveal";

/*
 * Three kinds of work, each in its own part of the section:
 *   1. UI showcase: live sites, judged by their interface (lib/showcase.ts).
 *   2. Products & freelance: my own products and my own client's work.
 *   3. Company projects: platforms built at Gravitones, piled up as big cards.
 * Wayline and QuickBite are UI builds, so they live in the showcase only.
 * /works still lists every project.
 */
const UI_BUILDS = new Set(["wayline-landing", "quickbite-landing"]);
const company = projects.filter((p) => p.engagement === "Gravitones");
const products = projects.filter((p) => p.engagement !== "Gravitones" && !UI_BUILDS.has(p.slug));

const parts = [
  { id: "works-showcase", title: "UI showcase", count: showcase.length },
  { id: "works-products", title: "Products & freelance", count: products.length },
  { id: "works-company", title: "Company projects", count: company.length },
];

const pad = (n: number) => String(n).padStart(2, "0");

/* md and up pile the company cards as you scroll; phones swipe through them. */
const WIDE = "(min-width: 768px)";
const subscribeWide = (onChange: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};
const isWide = () => window.matchMedia(WIDE).matches;

/**
 * The company platforms on phones: a row to swipe through, like the other two
 * parts. The scroll-pinned pile took a full screen per card there, about six
 * screens of scrolling for one part of one section.
 */
function CompanyRow() {
  const ref = useRef<HTMLDivElement>(null);
  const active = useSnapIndex(ref, company.length);
  return (
    <>
      <div
        ref={ref}
        className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {company.map((project, i) => (
          <ProjectCard key={project.slug} project={project} index={i} />
        ))}
      </div>
      <SwipeDots count={company.length} active={active} />
    </>
  );
}

/** A link in the row under the section: a list row on phones and tablets. */
function MoreLink({ href, external, children }: { href: string; external?: boolean; children: React.ReactNode }) {
  const className =
    "group flex items-center justify-between gap-4 border-b border-white/10 py-5 text-lg font-light text-neutral-300 transition-colors hover:text-white lg:border-0 lg:py-0 lg:text-xl";
  const inner = (
    <>
      <span className="whitespace-nowrap">{children}</span>
      <span aria-hidden="true" className={`text-neutral-500 transition-[color,translate] duration-300 group-hover:translate-x-1 group-hover:text-white ${external ? "lg:-ml-2" : "lg:hidden"}`}>
        {external ? "↗" : "→"}
      </span>
      <span className="hidden h-px w-12 bg-neutral-600 transition-all duration-300 group-hover:w-24 group-hover:bg-white lg:block" />
    </>
  );
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {inner}
    </a>
  ) : (
    <Link href={href} className={className}>
      {inner}
    </Link>
  );
}

/**
 * The company platforms as a numbered index beside their heading (large
 * screens). Each entry jumps to its card in the stack below, at the point
 * where that card has just pinned on top, then moves focus to the card's
 * link. Plain #anchors without JavaScript.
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
    <nav aria-labelledby="stack-index-label" className="hidden lg:block">
      <p id="stack-index-label" className="mb-4 font-mono text-[11px] uppercase tracking-widest text-neutral-500">
        At Gravitones
      </p>
      <Reveal as="ol" items stagger={0.06} y={16} className="border-t border-white/10">
        {company.map((p, i) => (
          <li key={p.slug}>
            <a
              href={`#${stackSlotId(p.slug)}`}
              onClick={(e) => jump(e, p.slug, i)}
              className="group/index flex items-center gap-4 border-b border-white/10 px-2 py-3 transition-colors hover:bg-white/[0.03] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-400"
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

function PartHeader({ n, id, kicker, title, children }: { n: number; id: string; kicker: string; title: string; children: React.ReactNode }) {
  return (
    <div className="mb-8 md:mb-12">
      <p className="mb-3 font-mono text-xs uppercase tracking-widest text-emerald-400">
        {pad(n)} / {kicker}
      </p>
      <h3 id={id} className="text-3xl font-bold tracking-tighter text-white md:text-5xl">
        {title}
      </h3>
      <p className="mt-4 max-w-2xl text-base font-light leading-relaxed text-neutral-300 md:text-lg">{children}</p>
    </div>
  );
}

export default function WorksSection() {
  const rowRef = useRef<HTMLDivElement>(null);
  const activeCard = useSnapIndex(rowRef, products.length);
  // The server renders the pile (wide screens, no JavaScript); phones swap
  // to the row on hydration, far below the fold.
  const wide = useSyncExternalStore(subscribeWide, isWide, () => true);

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
        <div className="mb-16 md:mb-24 lg:grid lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-7">
            <Eyebrow>01 / PORTFOLIO</Eyebrow>
            <RevealHeading
              id="works-heading"
              className="text-5xl font-bold tracking-tighter text-white md:text-7xl"
              lines={[{ text: "Selected" }, { text: "Works.", className: "text-neutral-500" }]}
            />
            <Reveal as="p" className="mt-6 max-w-xl text-lg font-light leading-relaxed text-neutral-300">
              Three kinds of work: live sites to judge the interface by, products of my own and for my own
              client, and the platforms I build as a developer at Gravitones.
            </Reveal>
          </div>
          <nav aria-label="Parts of this section" className="mt-10 lg:col-span-5 lg:mt-0">
            <Reveal as="ol" items stagger={0.06} y={16} className="border-t border-white/10">
              {parts.map((part, i) => (
                <li key={part.id}>
                  <a
                    href={`#${part.id}`}
                    className="group/part flex items-center gap-4 border-b border-white/10 px-2 py-3.5 transition-colors hover:bg-white/[0.03] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-400"
                  >
                    <span className="font-mono text-xs text-neutral-500">{pad(i + 1)}</span>
                    <span className="flex-1 text-lg font-medium tracking-tight text-neutral-200 transition-colors group-hover/part:text-white">
                      {part.title}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-widest text-neutral-500">{part.count}</span>
                    <span aria-hidden="true" className="text-neutral-600 transition-[color,translate] duration-300 group-hover/part:translate-y-0.5 group-hover/part:text-white">
                      ↓
                    </span>
                  </a>
                </li>
              ))}
            </Reveal>
          </nav>
        </div>

        {/* 1. UI showcase */}
        <section aria-labelledby="works-showcase" className="scroll-mt-24">
          <PartHeader n={1} id="works-showcase" kicker="Interface" title="UI showcase">
            Live sites built with motion and an eye for detail. Open any of them: they are the real thing.
          </PartHeader>
          <ShowcaseGallery />
        </section>

        {/* 2. Products & freelance */}
        <section aria-labelledby="works-products" className="mt-24 scroll-mt-24 md:mt-36">
          <PartHeader n={2} id="works-products" kicker="Own work" title="Products & freelance">
            Products I designed and run myself, and software for my own client, from the first idea to the
            live site.
          </PartHeader>
          {/* Phones: a row to swipe through; from md up, the grid. */}
          <div
            ref={rowRef}
            className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:gap-8 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden"
          >
            {products.map((project, i) => (
              <ProjectCard key={project.slug} project={project} index={i} />
            ))}
          </div>
          <SwipeDots count={products.length} active={activeCard} />
        </section>

        {/* 3. Company projects */}
        <section aria-labelledby="works-company" className="mt-24 scroll-mt-24 md:mt-36">
          <div className="lg:grid lg:grid-cols-12 lg:items-end lg:gap-12">
            <div className="lg:col-span-7">
              <PartHeader n={3} id="works-company" kicker="Gravitones" title="Company projects">
                Platforms built at Gravitones: apps, portals and the APIs behind them, in use by real
                customers. Each card says what my role was.
              </PartHeader>
            </div>
            <div className="mb-12 lg:col-span-5">
              <StackIndex />
            </div>
          </div>
          {wide ? <ProjectStack projects={company} /> : <CompanyRow />}
        </section>

        <div className="mt-16 border-t border-white/10 md:mt-24 lg:flex lg:items-center lg:justify-center lg:gap-12 lg:pt-16">
          <MoreLink href="/works">All case studies</MoreLink>
          <MoreLink href={`${STUDIO.url}/work`} external>
            Full write-ups at Rathaworks
          </MoreLink>
          <MoreLink href={AUTHOR.github} external>
            More on GitHub
          </MoreLink>
        </div>
      </div>
    </section>
  );
}
