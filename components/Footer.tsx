"use client";

import { motion, AnimatePresence, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import localFont from "next/font/local";
import GrainOverlay from "@/components/ui/GrainOverlay";
import ScrollVelocity from "@/components/bits/ScrollVelocity";
import TextPressure from "@/components/bits/TextPressure";
import Reveal from "@/components/ui/Reveal";
import { scrollToTarget } from "@/lib/smoothScroll";
import { AUTHOR, AVAILABILITY, PROFILES, RESUME, STUDIO } from "@/lib/site";
import { openResume, preloadResume } from "@/components/resume/resumeEvents";

/* Real pages only. The old list linked to /#works-style fragments, which
   Google collapses into the homepage, so they never counted as site structure.
   Descriptive anchors ("About Rasmiranjan Sahoo") also tell a crawler what
   each page is for. */
const FOOTER_NAV = [
  { name: "Home", href: "/" },
  { name: "Case Studies", href: "/works" },
  { name: "All Projects", href: "/projects" },
  { name: "About Rasmiranjan Sahoo", href: "/about" },
  { name: "Writing", href: "/writing" },
  { name: "Contact", href: "/contact" },
];

/*
 * `me` in the rel attribute is the identity claim: "this profile is the same
 * person as this site". It is only half a proof — the profile has to link back
 * — but it is the half that lives in the codebase.
 */
const socialLinks = [
  ...PROFILES.map((p) => ({ name: p.name, href: p.url, external: true, me: true })),
  { name: "Email", href: `mailto:${AUTHOR.email}`, external: false, me: false },
  { name: "Resume", href: RESUME.page, external: false, me: false },
];

/*
 * Mona Sans with its width axis, for the signature only: the site-wide copy
 * leaves the width axis out because it more than doubles the file. This one
 * holds just the nine capitals of the name (4.8 KB), so it is not preloaded.
 */
const pressureFont = localFont({
  src: "../app/fonts/mona-sans-pressure.woff2",
  weight: "200 900",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  fallback: ["sans-serif"],
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
});

/** What gets built — every item is backed by a project on this site. */
const SERVICES = [
  "Websites",
  "Mobile Apps",
  "E-commerce",
  "Booking Platforms",
  "Delivery Systems",
  "Business Software",
  "Admin Dashboards",
  "Payment Integrations",
];

const BackToTop = () => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // On phones it sits over content, so it only shows while scrolling back
    // up — the moment someone wants it. Larger screens keep it in place.
    let lastY = window.scrollY;
    const handleScroll = () => {
      const y = window.scrollY;
      const phone = window.innerWidth < 768;
      setShow(y > 500 && (!phone || y < lastY - 2));
      if (Math.abs(y - lastY) > 2) lastY = y;
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.button
          onClick={() => scrollToTarget(0)}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="fixed bottom-4 right-4 z-50 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 md:bottom-8 md:right-8 md:h-14 md:w-14 md:rounded-none bg-neutral-900/95 md:bg-neutral-900/80 md:backdrop-blur-md text-white shadow-2xl transition-colors hover:border-emerald-500 hover:text-emerald-500"
          aria-label="Back to top"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
          </svg>
        </motion.button>
      )}
    </AnimatePresence>
  );
};

/** Live time in Bhubaneswar — empty on the server so SSR and hydration agree. */
function LocalTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () =>
      setTime(
        new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }).format(new Date()),
      );
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums">{time || "—"}</span>;
}

/**
 * A round "Let's talk" badge: the label circles the arrow, and the whole
 * thing leans toward the cursor. It goes to /contact, the job-first form.
 */
function SpinBadge() {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.5 });

  const onMove = (e: React.MouseEvent) => {
    if (reduce || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * 0.3);
    y.set((e.clientY - (r.top + r.height / 2)) * 0.3);
  };

  return (
    <motion.a
      ref={ref}
      href="/contact"
      onMouseMove={onMove}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
      style={{ x: sx, y: sy }}
      aria-label="Contact Rasmiranjan Sahoo about a role"
      data-track="hire_click"
      data-track-label="footer"
      className="group relative grid h-36 w-36 shrink-0 place-items-center rounded-full md:h-44 md:w-44"
    >
      <svg
        viewBox="0 0 200 200"
        aria-hidden="true"
        className="absolute inset-0 h-full w-full animate-[spin_18s_linear_infinite]"
      >
        <defs>
          <path id="footer-ring" d="M100,100 m-80,0 a80,80 0 1,1 160,0 a80,80 0 1,1 -160,0" />
        </defs>
        <text className="fill-neutral-300 font-mono text-[15px] uppercase">
          <textPath href="#footer-ring" textLength="500" lengthAdjust="spacing">
            Let&apos;s talk ✦ Hire me ✦ Let&apos;s talk ✦ Hire me ✦
          </textPath>
        </text>
      </svg>
      <span className="relative grid h-16 w-16 place-items-center rounded-full bg-white text-black shadow-[0_0_40px_rgba(255,255,255,0.15)] transition-all duration-500 group-hover:scale-110 group-hover:bg-emerald-400 group-hover:shadow-[0_0_60px_rgba(52,211,153,0.45)] md:h-20 md:w-20">
        <svg
          aria-hidden="true"
          className="h-6 w-6 transition-transform duration-500 group-hover:rotate-45"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 17 17 7M9 7h8v8" />
        </svg>
      </span>
    </motion.a>
  );
}

/** One row of the band: services with a star after each, every other one outlined. */
function ServicesRow({ items, offset = 0 }: { items: string[]; offset?: number }) {
  return (
    <span className="flex items-center gap-8 pr-8 md:gap-12 md:pr-12">
      {items.map((s, i) => (
        <span key={s} className="flex items-center gap-8 md:gap-12">
          <span className={(i + offset) % 2 ? "footer-outline" : "text-white"}>{s}</span>
          <span aria-hidden="true" className="text-xl text-emerald-400 md:text-4xl">
            ✦
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * The closing signature: the name in React Bits' Text Pressure. Letters near
 * the cursor swell heavier, wider and green; with no cursor on it, a slow
 * wave of weight runs along the name instead.
 */
function NameSignature() {
  return (
    <div className="relative z-10 mx-auto max-w-7xl overflow-x-clip px-6 pt-10 pb-6 md:pt-20 md:pb-12">
      <TextPressure
        lines={["RASMIRANJAN", "SAHOO"]}
        fontFamily={pressureFont.style.fontFamily}
        textColor="#d4d4d4"
        pressureColor="#34d399"
        wdth={[75, 100]}
        className="text-[12vw]"
      />
    </div>
  );
}

function FooterLink({
  href,
  children,
  external = false,
  rel,
  onClick,
  onPointerEnter,
}: {
  href: string;
  children: React.ReactNode;
  external?: boolean;
  rel?: string;
  onClick?: (e: React.MouseEvent) => void;
  onPointerEnter?: () => void;
}) {
  const inner = (
    <>
      <span className="relative">
        {children}
        {/* Underline that draws in from the left and leaves to the right. */}
        <span className="absolute -bottom-0.5 left-0 h-px w-full origin-right scale-x-0 bg-emerald-400 transition-transform duration-500 ease-out group-hover/link:origin-left group-hover/link:scale-x-100" />
      </span>
      {external && (
        <span
          aria-hidden="true"
          className="text-neutral-500 transition-all duration-300 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5 group-hover/link:text-emerald-400"
        >
          ↗
        </span>
      )}
    </>
  );
  const className =
    "group/link inline-flex items-center gap-1.5 py-1.5 text-[15px] text-neutral-300 transition-colors hover:text-white";

  return href.startsWith("/") ? (
    <Link href={href} className={className} onClick={onClick} onPointerEnter={onPointerEnter}>
      {inner}
    </Link>
  ) : (
    <a href={href} className={className} {...(external ? { target: "_blank", rel } : {})}>
      {inner}
    </a>
  );
}

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-black text-white">
      <GrainOverlay />
      <BackToTop />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-[19rem] left-1/2 h-[760px] w-[1240px] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(16,185,129,0.08),transparent)]"
      />

      {/* What I build, in two rows (React Bits' Scroll Velocity) that run
          faster and lean as you scroll, and turn round when you scroll up. */}
      <div className="relative z-10 border-b border-white/10 py-5 md:py-10">
        <ScrollVelocity
          texts={[<ServicesRow key="a" items={SERVICES.slice(0, 4)} />, <ServicesRow key="b" items={SERVICES.slice(4)} offset={1} />]}
          velocity={40}
          numCopies={4}
          skewWithVelocity={8}
          fadeEdges
          rowClassName="space-y-2 md:space-y-5"
          scrollerClassName="text-3xl font-bold leading-tight tracking-tighter md:text-6xl"
        />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-6 pt-12 md:pt-24">
        <Reveal
          items
          stagger={0.12}
          y={28}
          duration={0.8}
          className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-12 md:gap-10"
        >
          <div className="col-span-2 md:col-span-6 lg:col-span-5">
            <p className="max-w-sm text-lg font-light leading-relaxed text-neutral-200 md:text-2xl">
              Full-stack and React Native developer: marketplaces, booking and delivery platforms,
              mobile apps and business software.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 md:mt-8">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3.5 py-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                <span className="font-mono text-[11px] uppercase tracking-widest text-emerald-300">
                  {AVAILABILITY.status}
                </span>
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-widest text-neutral-300">
                Bhubaneswar · <LocalTime />
              </span>
            </div>
          </div>

          <div className="md:col-span-3">
            <h2 className="mb-5 font-mono text-xs uppercase tracking-widest text-neutral-500">/ Navigation</h2>
            <ul>
              {FOOTER_NAV.map((link) => (
                <li key={link.href}>
                  <FooterLink href={link.href}>{link.name}</FooterLink>
                </li>
              ))}
              <li>
                <FooterLink href={STUDIO.url} external rel="noopener noreferrer">
                  Rathaworks
                </FooterLink>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 lg:col-span-2">
            <h2 className="mb-5 font-mono text-xs uppercase tracking-widest text-neutral-500">/ Elsewhere</h2>
            <ul>
              {socialLinks.map((link) => (
                <li key={link.name}>
                  <FooterLink
                    href={link.href}
                    external={link.external}
                    rel={link.me ? "me noopener noreferrer" : "noopener noreferrer"}
                    {...(link.href === RESUME.page
                      ? { onClick: (e: React.MouseEvent) => openResume(e), onPointerEnter: preloadResume }
                      : {})}
                  >
                    {link.name}
                  </FooterLink>
                </li>
              ))}
            </ul>
          </div>

          {/* From md only: on phones the contact section right above already
              asks. Its own row until lg: in a two-column slot it covered the links. */}
          <div className="hidden md:col-span-12 md:flex md:justify-center lg:col-span-2 lg:justify-end">
            <SpinBadge />
          </div>
        </Reveal>
      </div>

      <NameSignature />

      <div className="relative z-10 mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 border-t border-white/10 px-6 py-6 text-center font-mono md:py-8 md:text-left text-[11px] uppercase tracking-widest text-neutral-500 md:flex-row">
        <p>© {year} Rasmiranjan Sahoo. All rights reserved.</p>
        <p>
          Designed &amp; built in <span className="text-neutral-200">Bhubaneswar, India</span>
        </p>
      </div>

      <style jsx global>{`
        .footer-outline {
          -webkit-text-stroke: 1px rgba(255, 255, 255, 0.25);
          color: transparent;
        }
        @media (min-width: 768px) {
          .footer-outline {
            -webkit-text-stroke: 1.5px rgba(255, 255, 255, 0.25);
          }
        }
      `}</style>
    </footer>
  );
}
