"use client";

import React, { useRef, memo } from "react";
import Image from "next/image";
import Link from "next/link";
import GrainOverlay from "@/components/ui/GrainOverlay";
import RevealHeading from "@/components/ui/RevealHeading";
import Eyebrow from "@/components/ui/Eyebrow";
import CountUp from "@/components/ui/CountUp";
import WordReveal from "@/components/ui/WordReveal";
import ResumeLink from "@/components/resume/ResumeLink";
import EducationScores from "@/components/ui/EducationScores";
import ProfileCard from "@/components/bits/ProfileCard";
import GravitonesIdCard from "@/components/ui/GravitonesIdCard";
import { useLazyGsap } from "@/lib/useLazyGsap";
import { useReveal } from "@/lib/useReveal";
import { AVAILABILITY, PORTRAIT, STATS, STUDIO } from "@/lib/site";

/* Each project name links to its own page: descriptive internal anchors are
   how Google learns what /works/bookiee etc. are about. */
const inlineLink =
  "text-white underline decoration-emerald-500/30 underline-offset-8 hover:decoration-emerald-500";

/* Job-first: the current job leads, the studio follows. */
const experiences = [
  {
    id: "01",
    title: "Software Development Engineer",
    company: "Gravitones",
    date: "Oct 2025 — Present",
    description:
      "Lead developer on client platforms: the Zyrilo creator app (live on Google Play and the App Store), the Bookiee bus-booking platform, a five-app restaurant delivery system for Devee Kitchen and the Vedrastores marketplace (sole developer) — and lead on the Bidyasagar Classes coaching platform since May 2026. Also frontend developer on Hike Cinema, a micro-drama streaming app, since May 2026: its admin portal and website.",
    tags: ["Architecture", "React Native", "MERN", "Leadership"],
  },
  {
    id: "02",
    title: "Founder",
    company: "Rathaworks",
    date: "2026 — Present",
    description:
      "A one-developer studio for websites, apps and business software — fixed-price proposals, weekly demos, and code the client owns from day one. work.rasmiranjan.in",
    tags: ["Client Projects", "Full-Stack", "React Native", "Fixed Price"],
  },
  {
    id: "03",
    title: "MERN Intern",
    company: "Gravity Engineering Services",
    date: "Sept 2025 — Oct 2025",
    description:
      "Contributed to a multi-tenant platform — shipping features, fixing bugs and hardening the data layer.",
    tags: ["Node.js", "DB Design", "React"],
  },
  {
    id: "04",
    title: "Continuous Learning",
    company: "Self-Development",
    date: "Ongoing",
    description:
      "Certified in Generative AI Fundamentals by Chai Code. Now learning to build with LLM APIs — OpenAI and LangChain — in side projects.",
    tags: ["Generative AI", "OpenAI API", "LangChain"],
  },
];

/*
 * Stats a client can verify against the case study, rather than round numbers
 * the timeline directly below contradicts. ("3+ Years Exp." sat above a
 * history starting Sept 2025; "20+ Projects" above a single project.)
 */
const stats = [
  { value: STATS.websites, suffix: "", label: "Websites & Portals" },
  { value: STATS.apps, suffix: "", label: "Mobile Apps" },
  { value: 5, suffix: "", label: "Platforms Led at Gravitones" },
];

const ExperienceCard = memo(({ data }: { data: (typeof experiences)[0] }) => (
  <div
    data-experience=""
    className="group relative border-l border-white/10 pl-6 md:pl-12 py-6 md:py-8 transition-colors hover:border-emerald-500/50"
  >
    {/* Lit by default (no JS, reduced motion). The timeline's scroll
        animation shows the grey layer until the drawn line reaches it; a
        layer, not a colour tween, so lit is exactly Tailwind's emerald. */}
    <span
      aria-hidden="true"
      data-timeline-dot=""
      className="absolute -left-[5px] top-8 md:top-10 z-10 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-4 ring-neutral-950"
    >
      <span data-dot-off="" className="absolute inset-0 rounded-full bg-neutral-800 opacity-0" />
    </span>

    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-2 mb-3 md:mb-4">
      <h4 className="text-xl font-bold text-white group-hover:text-emerald-400 transition-colors">
        {data.title}
      </h4>
      <span className="font-mono text-xs text-neutral-400 bg-white/5 px-2 py-1 rounded">
        {data.date}
      </span>
    </div>

    <p className="mb-2 text-sm font-mono text-neutral-400 uppercase tracking-wider">
      {data.company}
    </p>

    <p className="text-[15px] md:text-base text-neutral-300 leading-relaxed max-w-xl mb-4 md:mb-6">{data.description}</p>

    <div className="flex flex-wrap gap-2">
      {data.tags.map((tag) => (
        <span
          key={tag}
          className="text-[10px] uppercase tracking-wider text-neutral-400 border border-white/5 px-2 py-1 rounded hover:border-white/20 transition-colors"
        >
          {tag}
        </span>
      ))}
    </div>
  </div>
));
ExperienceCard.displayName = "ExperienceCard";

export default function AboutSection() {
  /*
   * The career timeline draws itself as you scroll through it: an emerald
   * line grows down the grey rail and each dot lights the moment the line
   * reaches it, both on one scrubbed timeline, so scrolling back undoes it.
   */
  const timelineRef = useRef<HTMLDivElement>(null);
  useLazyGsap(timelineRef, ({ gsap }, rail) => {
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: rail, start: "top 75%", end: "bottom 55%", scrub: 0.5 },
    });
    tl.fromTo(rail.querySelector("[data-timeline-line]"), { scaleY: 0 }, { scaleY: 1, duration: 1 }, 0);
    const height = rail.offsetHeight;
    rail.querySelectorAll<HTMLElement>("[data-timeline-dot]").forEach((dot) => {
      const at = Math.min(0.98, (dot.offsetTop + dot.parentElement!.offsetTop) / height);
      tl.fromTo(dot.firstElementChild, { opacity: 1 }, { opacity: 0, duration: 0.02 }, at)
        .fromTo(dot, { scale: 1 }, { scale: 1.7, duration: 0.02, yoyo: true, repeat: 1 }, at);
    });
  });
  // Each role fades up as it scrolls in, ahead of the line reaching its dot.
  useReveal(timelineRef, { items: "[data-experience]" });

  return (
    /* overflow-clip, not hidden: hidden made the section a scroll container,
       so the portrait column's lg:sticky never stuck. */
    <section
      id="about"
      aria-labelledby="about-heading"
      className="relative bg-neutral-950 py-20 md:py-32 text-white overflow-clip"
    >
      <GrainOverlay />

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        <div className="mb-12 md:mb-24">
          <Eyebrow>02 / ABOUT ME</Eyebrow>
          <RevealHeading
            id="about-heading"
            className="text-5xl md:text-7xl font-bold tracking-tighter"
            lines={[{ text: "Engineer." }, { text: "Problem Solver.", className: "text-neutral-500" }]}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          <div className="lg:col-span-5 relative">
            <div className="lg:sticky lg:top-24">
              {/* A real <figure>/<figcaption> pair. The caption is what tells
                  Google Images who the face belongs to — an alt attribute alone
                  is a weaker signal than alt plus adjacent visible text.
                  The photo sits in React Bits' Profile Card: it tilts toward
                  the cursor with a holographic sheen and comes into colour.
                  On large screens the tile's max height crops the photo so the
                  whole stuck column, stats and resume button included, fits
                  under the header on a laptop: the card frame and the rest of
                  the column take about 18rem, plus 6rem above it and a margin
                  below. */}
              {/* On large, capable screens the photo becomes a Gravitones ID card
                  hanging on a lanyard; the server HTML and everyone else keep
                  the photo below. */}
              <GravitonesIdCard
                className="-mx-8 h-[max(28rem,calc(100svh-19rem))] [mask-image:linear-gradient(to_bottom,transparent,black_16%,black_92%,transparent)]"
                fallback={
                  <figure className="m-0 flex items-end gap-4 sm:block">
                    <ProfileCard
                      name="Rasmiranjan Sahoo"
                      title="Full-stack & React Native developer"
                      infoClassName="max-sm:hidden"
                      tileClassName="lg:max-h-[max(16rem,calc(100svh-25.5rem))]"
                      radius={18}
                      holo={0.35}
                      glare={0.45}
                      tiltStrength={10}
                      parallax={10}
                      className="group w-36 shrink-0 sm:w-full sm:max-w-md"
                    >
                      <Image
                        src={PORTRAIT.portrait.src}
                        alt={PORTRAIT.alt}
                        fill
                        sizes="(max-width: 640px) 144px, (max-width: 1024px) 100vw, 40vw"
                        className="object-cover object-[50%_25%] grayscale transition-[filter] duration-700 group-hover:grayscale-0"
                      />
                    </ProfileCard>
                    <figcaption className="max-w-md text-xs leading-relaxed text-neutral-400 sm:mt-3">
                      {PORTRAIT.caption}
                    </figcaption>
                  </figure>
                }
              />

              {/* Phones skip this row: the hero already shows the same three
                  numbers one scroll up. */}
              <dl className="mt-6 hidden grid-cols-3 gap-3 sm:mt-8 sm:grid sm:gap-4">
                {stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="border border-white/5 bg-white/5 p-4 text-center"
                  >
                    <dd className="text-2xl font-bold text-white flex justify-center">
                      <CountUp value={stat.value} suffix={stat.suffix} duration={2} />
                    </dd>
                    <dt className="mt-1 font-mono text-[10px] uppercase text-neutral-400">
                      {stat.label}
                    </dt>
                  </div>
                ))}
              </dl>

              {/* Opens the animated viewer, which has the Download button. */}
              <ResumeLink className="group relative mt-8 flex w-full items-center justify-center gap-3 overflow-hidden border border-white/20 bg-transparent py-4 text-sm font-medium uppercase tracking-widest text-white transition-colors duration-300 hover:border-white hover:text-black">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white transition-transform duration-500 ease-out group-hover:scale-x-100"
                />
                <span className="relative">View Resume</span>
                <svg
                  aria-hidden="true"
                  className="relative h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 17L17 7m0 0H8m9 0v9" />
                </svg>
              </ResumeLink>
            </div>
          </div>

          <div className="lg:col-span-7">
            <WordReveal className="mb-12 md:mb-20 space-y-6 md:space-y-8 text-[17px] md:text-xl font-light leading-relaxed text-neutral-300">
              <p>
                I&apos;m Rasmiranjan Sahoo, <span className="text-white">Rasmi</span> to most people: a{" "}
                <span className="text-white font-normal underline decoration-emerald-500/30 underline-offset-8">
                  full-stack developer
                </span>{" "}
                based in <span className="text-white">Bhubaneswar, Odisha</span>, and a Software Development
                Engineer at Gravitones. I architect digital products that don&apos;t just work, but hold up
                under real traffic. I also run{" "}
                <a href={STUDIO.url} className="text-white underline decoration-emerald-500/30 underline-offset-8 hover:decoration-emerald-500">
                  Rathaworks
                </a>
                , a small studio for client projects.
              </p>
              <p>
                In the last year I&apos;ve been lead developer on five client platforms at
                Gravitones — the{" "}
                <Link href="/works/zyrilo" className={inlineLink}>
                  Zyrilo creator app
                </Link>{" "}
                (live on Google Play and the App Store), the{" "}
                <Link href="/works/bookiee" className={inlineLink}>
                  Bookiee bus-booking platform
                </Link>
                , a{" "}
                <Link href="/works/restaurant-delivery" className={inlineLink}>
                  five-app restaurant delivery system
                </Link>{" "}
                for Devee Kitchen, the{" "}
                <Link href="/works/vedrastores" className={inlineLink}>
                  Vedrastores marketplace
                </Link>{" "}
                for Kenya and the{" "}
                <Link href="/works/bidyasagar" className={inlineLink}>
                  Bidyasagar Classes coaching platform
                </Link>
                , and frontend developer on{" "}
                <Link href="/works/hike-cinema" className={inlineLink}>
                  Hike Cinema
                </Link>
                &apos;s micro-drama streaming platform — and built a{" "}
                <Link href="/works/qcs" className={inlineLink}>
                  CMS-driven corporate site
                </Link>{" "}
                for my own client, QCS.{" "}
                <Link
                  href="/works"
                  className="text-white underline decoration-emerald-500/30 underline-offset-8 hover:decoration-emerald-500"
                >
                  See them all
                </Link>
                .
              </p>
              <p>
                I work across the{" "}
                <span className="text-white font-normal">whole product</span> — web, mobile and the
                backend behind them. Whether it&apos;s <span className="text-white">Next.js</span> or{" "}
                <span className="text-white">React Native</span>, I handle the whole stack —
                architecture, backend, interface and release.
              </p>
              {/* Descriptive anchor text, pointing at the entity page. This is
                  the internal link that tells Google which URL is canonical for
                  the query "Rasmiranjan Sahoo". */}
              <p className="text-base text-neutral-400">
                <Link
                  href="/about"
                  className="text-white underline decoration-emerald-500/30 underline-offset-8 hover:decoration-emerald-500"
                >
                  More about Rasmiranjan Sahoo
                </Link>{" "}
                — background, stack, career and answers to the questions I get asked most.
              </p>
            </WordReveal>

            <div>
              <h3 className="mb-8 font-mono text-sm text-emerald-400">/ CAREER_HISTORY</h3>
              {/* The timeline draws itself as you scroll through it: an emerald
                  line grows over the grey rail, lighting each dot it reaches. */}
              <div ref={timelineRef} className="relative">
                <span
                  aria-hidden="true"
                  data-timeline-line=""
                  className="pointer-events-none absolute left-0 top-0 h-full w-px origin-top bg-gradient-to-b from-emerald-400 via-emerald-500/70 to-emerald-500/10"
                />
                {experiences.map((exp) => (
                  <ExperienceCard key={exp.id} data={exp} />
                ))}
              </div>
            </div>

            <div className="mt-12 md:mt-16">
              <h3 className="mb-6 font-mono text-sm text-emerald-400">/ EDUCATION</h3>
              <EducationScores headingLevel="h4" />
            </div>

            <div className="mt-12 md:mt-20 border-t border-white/10 pt-10">
              <p className="mb-4 text-neutral-300">
                Hiring for a {AVAILABILITY.roles} role?
              </p>
              <Link
                href="#contact"
                className="inline-block text-3xl font-bold text-white hover:text-emerald-400 transition-colors"
              >
                Let&apos;s talk &rarr;
              </Link>
              <p className="mt-4 text-sm text-neutral-400">
                Have a client project instead? It runs through my studio,{" "}
                <a href={STUDIO.contact} className="text-white underline decoration-emerald-500/40 underline-offset-4 hover:decoration-emerald-500">
                  Rathaworks
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
