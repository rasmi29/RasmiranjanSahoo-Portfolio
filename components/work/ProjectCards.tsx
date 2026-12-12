"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { projectHref, type Project } from "@/lib/projects";
import { DUR } from "@/lib/motion";
import Reveal from "@/components/ui/Reveal";
import SpotlightCard from "@/components/bits/SpotlightCard";
import CoverTransition from "@/components/work/CoverTransition";

const EMERALD = "#34d399";

const ENGAGEMENT: Record<Project["engagement"], string> = {
  Gravitones: "Built at Gravitones",
  Freelance: "Freelance client",
  Personal: "Personal project",
};

/**
 * The whole card is one link to the project's page on this site, which in turn
 * links to the studio's full write-up and the live product. The shell is React
 * Bits' Spotlight Card: an emerald light follows the cursor, the border lights
 * up nearest to it, and it centres on the card when the link has keyboard focus.
 */
function CardLink({
  project,
  className = "",
  accent = EMERALD,
  children,
}: {
  project: Project;
  className?: string;
  /** Colour of the cursor light and border glow. */
  accent?: string;
  children: React.ReactNode;
}) {
  const href = projectHref(project);
  const external = href.startsWith("http");

  return (
    <SpotlightCard
      spotlightColor={accent}
      intensity={0.14}
      spotlightSize={340}
      borderGlow={0.85}
      className="group h-full rounded-[2rem] transition-transform duration-500 hover:-translate-y-1"
    >
      <Link
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className={`relative flex h-full rounded-[inherit] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-400 ${className}`}
      >
        {children}
      </Link>
    </SpotlightCard>
  );
}

/**
 * Year, type and who it was built for. `accent` colours the type label;
 * `status: false` leaves out the "In development" pill for a card that shows
 * the status elsewhere.
 */
export function ProjectMeta({ project, accent, status = true }: { project: Project; accent?: string; status?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-neutral-300">
        {project.year}
      </span>
      <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-400" style={accent ? { color: accent } : undefined}>
        {project.type}
      </span>
      <span className="rounded-full border border-white/10 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-neutral-400">
        {ENGAGEMENT[project.engagement]}
      </span>
      {status && project.status === "In development" && (
        <span className="rounded-full border border-amber-400/30 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-amber-300">
          In development
        </span>
      )}
    </div>
  );
}

function Cta({ project, accent }: { project: Project; accent?: string }) {
  return (
    <span
      className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-white transition-colors group-hover:text-emerald-400"
      style={accent ? { color: accent } : undefined}
    >
      {project.hasCaseStudy ? "Read case study" : "View project"}
      <svg aria-hidden="true" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
      </svg>
    </span>
  );
}

/** `phoneCount` hides the rest below lg, where the card has less room. */
function Outcomes({ project, count, phoneCount = count }: { project: Project; count: number; phoneCount?: number }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
      {project.outcomes.slice(0, count).map((o, i) => (
        <div key={o.label} className={i >= phoneCount ? "max-lg:hidden" : ""}>
          <dt className="text-[10px] uppercase tracking-widest text-neutral-400">{o.label}</dt>
          <dd className="text-lg font-semibold tracking-tight text-white">{o.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The lead project: wide, image-first. */
export function FeaturedProjectCard({ project }: { project: Project }) {
  return (
    <Reveal y={32} duration={DUR.hero}>
      <CardLink project={project} className="flex-col lg:min-h-[480px] lg:flex-row">
        <CoverTransition slug={project.slug}>
          <div className="relative h-[260px] overflow-hidden border-b border-white/10 sm:h-[340px] lg:h-auto lg:w-[60%] lg:border-r lg:border-b-0">
            <Image
              src={project.cover.src}
              alt={project.cover.alt}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 60vw"
              className="object-cover object-top transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
            />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
          </div>
        </CoverTransition>
        <div className="relative flex flex-col justify-center gap-6 bg-black/40 p-8 lg:w-[40%] lg:p-12">
          <ProjectMeta project={project} />
          <h3 className="text-4xl font-bold leading-[0.95] tracking-tighter text-white lg:text-5xl">{project.title}</h3>
          <p className="text-base font-light leading-relaxed text-neutral-300">{project.description}</p>
          <Outcomes project={project} count={4} />
          <Cta project={project} />
        </div>
      </CardLink>
    </Reveal>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "Live" with a beating dot, or "In development", in the card's colour. */
function StatusBadge({ project, accent }: { project: Project; accent: string }) {
  const live = project.status === "Live";
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border bg-black/75 px-3 py-1 font-mono text-[10px] uppercase tracking-widest"
      style={{ borderColor: `${accent}55`, color: live ? accent : "#d4d4d4" }}
    >
      <span aria-hidden="true" className="relative flex h-1.5 w-1.5">
        {live && <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-70" style={{ backgroundColor: accent }} />}
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full" style={{ backgroundColor: live ? accent : "#737373" }} />
      </span>
      {project.status}
    </span>
  );
}

/**
 * A card in the homepage's stack (components/work/ProjectStack.tsx): the same
 * image-first layout as the featured card, at a fixed height set by the stack
 * so every card fits on screen while it is pinned. On phones the image takes
 * whatever height the text leaves.
 *
 * Each card wears its product's colour (`project.accent`): the cursor light,
 * a line along the top edge, a glow behind the text, the type label and the
 * call to action. `data-stack-zoom` and `data-stack-text` are what the stack
 * animates as the card slides into place.
 */
export function StackCard({ project, index, total }: { project: Project; index: number; total: number }) {
  const accent = project.accent ?? EMERALD;
  return (
    <CardLink project={project} accent={accent} className="flex-col lg:flex-row">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 top-0 z-[2] h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
      />
      <CoverTransition slug={project.slug}>
      <div className="relative min-h-0 flex-1 overflow-hidden border-b border-white/10 lg:w-[58%] lg:flex-none lg:border-r lg:border-b-0">
        {/* A wrapper takes the stack's zoom, so the image keeps its own hover scale. */}
        <div data-stack-zoom="" className="absolute inset-0">
          <Image
            src={project.cover.src}
            alt={project.cover.alt}
            fill
            sizes="(max-width: 1024px) 100vw, 58vw"
            className="object-cover object-top transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
          />
        </div>
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-70 mix-blend-soft-light"
          style={{ background: `radial-gradient(120% 90% at 0% 100%, ${accent}, transparent 60%)` }}
        />
        <span
          aria-hidden="true"
          className="absolute top-4 left-4 rounded-full border border-white/15 bg-black/75 px-3 py-1 font-mono text-[10px] tracking-widest text-neutral-200 lg:top-6 lg:left-6"
        >
          {pad(index + 1)} / {pad(total)}
        </span>
        <span className="absolute top-4 right-4 lg:top-6 lg:right-6">
          <StatusBadge project={project} accent={accent} />
        </span>
      </div>
      </CoverTransition>
      <div className="relative flex shrink-0 flex-col justify-center overflow-hidden bg-black/40 p-6 sm:p-8 lg:w-[42%] lg:p-10 xl:p-12">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-48 -right-48 h-[28rem] w-[28rem] opacity-[0.2] transition-opacity duration-700 group-hover:opacity-30"
          style={{ background: `radial-gradient(closest-side, ${accent}, transparent)` }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-6 right-3 select-none font-mono text-[6.5rem] font-bold leading-none tracking-tighter text-white/[0.035] lg:-bottom-8 lg:right-6 lg:text-[11rem]"
        >
          {pad(index + 1)}
        </span>
        <div data-stack-text="" className="relative flex flex-col gap-4 lg:gap-5">
          <ProjectMeta project={project} accent={accent} status={false} />
          <h3 className="text-3xl font-bold leading-[0.95] tracking-tighter text-white lg:text-5xl">{project.title}</h3>
          <p className="line-clamp-2 text-sm font-light leading-relaxed text-neutral-300 sm:line-clamp-3 lg:line-clamp-4 lg:text-base">
            {project.description}
          </p>
          <Outcomes project={project} count={4} phoneCount={2} />
          <Cta project={project} accent={accent} />
        </div>
      </div>
    </CardLink>
  );
}

/** Every other project: compact, stacked. */
export function ProjectCard({ project, index = 0 }: { project: Project; index?: number }) {
  return (
    <Reveal y={32} delay={(index % 3) * 0.08} className="h-full w-[85%] shrink-0 snap-start md:w-auto">
      <CardLink project={project} className="h-full flex-col">
        <CoverTransition slug={project.slug}>
          <div className="relative aspect-[16/10] overflow-hidden border-b border-white/10 bg-neutral-950">
            <Image
              src={project.cover.src}
              alt={project.cover.alt}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
              className="object-cover object-top transition-transform duration-[1200ms] ease-out group-hover:scale-[1.05]"
            />
          </div>
        </CoverTransition>
        <div className="relative flex flex-1 flex-col gap-5 p-7">
          <ProjectMeta project={project} />
          <div>
            <h3 className="text-2xl font-bold tracking-tighter text-white lg:text-3xl">{project.title}</h3>
            <p className="mt-3 line-clamp-3 text-sm font-light leading-relaxed text-neutral-300">{project.description}</p>
          </div>
          <div className="mt-auto flex flex-col gap-5">
            <Outcomes project={project} count={2} />
            <Cta project={project} />
          </div>
        </div>
      </CardLink>
    </Reveal>
  );
}
