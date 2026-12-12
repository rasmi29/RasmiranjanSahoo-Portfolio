"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import GrainOverlay from "@/components/ui/GrainOverlay";
import ResumeLink from "@/components/resume/ResumeLink";
import MotionToggle from "@/components/ui/MotionToggle";
import { openCommandMenu, preloadCommandMenu } from "@/lib/commandMenu";
import { NAV_ITEMS, RESUME } from "@/lib/site";
import { lockScroll, scrollToTarget, unlockScroll } from "@/lib/smoothScroll";
import { reducedMotion } from "@/lib/motionPreference";

type Gsap = typeof import("gsap").gsap;

const noSubscribe = () => () => {};
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** Opens the Ctrl+K / ⌘K quick menu (components/command). */
function QuickMenuButton() {
  const mac = useSyncExternalStore(noSubscribe, isMac, () => false);
  return (
    <button
      type="button"
      onClick={openCommandMenu}
      onPointerEnter={preloadCommandMenu}
      onFocus={preloadCommandMenu}
      aria-label="Search the site"
      aria-keyshortcuts={mac ? "Meta+K" : "Control+K"}
      className="ml-2 flex items-center gap-2 border border-white/15 px-2.5 py-1.5 text-neutral-400 transition-colors hover:border-emerald-400/60 hover:text-white"
    >
      <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <circle cx="11" cy="11" r="7" />
        <path strokeLinecap="round" d="m20 20-3.5-3.5" />
      </svg>
      <kbd className="font-mono text-[10px] tracking-widest">{mac ? "⌘K" : "CTRL K"}</kbd>
    </button>
  );
}

/*
 * The phone menu opens the way React Bits' Staggered Menu does: two coloured
 * layers sweep in from the right, the sheet follows, then each link rises
 * into place. Closing slides the lot back out. React Bits' component brings
 * its own header and leaves the closed panel in the tab order, so only the
 * choreography is borrowed; the dialog, focus trap and scroll lock are ours.
 *
 * GSAP core loads when the page is idle on a phone (the homepage has it
 * already), so the first tap never waits on it. Under reduced motion the
 * menu simply appears and disappears.
 */
export default function Header() {
  /* "closing" keeps the menu on screen while it slides out; the scroll lock
     and focus trap are already released by then. */
  const [menu, setMenu] = useState<"closed" | "open" | "closing">("closed");
  const isMenuOpen = menu === "open";
  const gsapRef = useRef<Gsap | null>(null);
  const [isHidden, setIsHidden] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const { scrollY } = useScroll();
  const lastYRef = useRef(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  useMotionValueEvent(scrollY, "change", (y) => {
    const diff = y - lastYRef.current;
    if (Math.abs(diff) > 50) {
      setIsHidden(diff > 0);
      lastYRef.current = y;
    }
  });

  /* Scroll-spy via IntersectionObserver — the old version ran
     getBoundingClientRect() for every section on every scroll event. */
  useEffect(() => {
    const sections = NAV_ITEMS.map((i) =>
      document.getElementById(i.section),
    ).filter((el): el is HTMLElement => Boolean(el));
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActiveSection(visible.target.id);
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: [0, 0.25, 0.5, 1] },
    );

    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  const loadGsap = useCallback(
    () =>
      import("gsap").then((m) => {
        gsapRef.current = m.gsap;
      }),
    [],
  );

  useEffect(() => {
    if (!window.matchMedia("(max-width: 1023px)").matches) return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => void loadGsap());
    return () => cancel(id);
  }, [loadGsap]);

  const openMenu = () => {
    if (gsapRef.current || reducedMotion()) setMenu("open");
    else void loadGsap().then(() => setMenu("open"));
  };

  const closeMenu = useCallback(() => {
    setMenu((m) => (m !== "open" ? m : gsapRef.current && !reducedMotion() ? "closing" : "closed"));
  }, []);

  /* Open: layers, then the sheet, then the links. Runs before paint, so the
     menu never flashes in its final place first. */
  useLayoutEffect(() => {
    const g = gsapRef.current;
    const panel = panelRef.current;
    if (menu !== "open" || !g || !panel || reducedMotion()) return;
    const q = (sel: string) => panel.querySelectorAll(sel);
    const tl = g
      .timeline()
      .fromTo(q("[data-menu-layer]"), { xPercent: 100 }, { xPercent: 0, duration: 0.5, ease: "power4.out", stagger: 0.07 }, 0)
      .fromTo(q("[data-menu-sheet]"), { xPercent: 100 }, { xPercent: 0, duration: 0.65, ease: "power4.out" }, 0.15)
      .fromTo(
        q("[data-menu-label]"),
        { yPercent: 140, rotate: 10 },
        { yPercent: 0, rotate: 0, duration: 1, ease: "power4.out", stagger: 0.08 },
        0.25,
      )
      .fromTo(q("[data-menu-num]"), { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "power2.out", stagger: 0.08 }, 0.35)
      .fromTo(q("[data-menu-foot]"), { y: 25, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: "power3.out" }, 0.45);
    return () => {
      tl.kill();
    };
  }, [menu]);

  /* Close: everything slides back out to the right, then unmounts. */
  useLayoutEffect(() => {
    const g = gsapRef.current;
    const panel = panelRef.current;
    if (menu !== "closing" || !g || !panel) return;
    const tween = g.to(panel.querySelectorAll("[data-menu-layer], [data-menu-sheet]"), {
      xPercent: 100,
      duration: 0.32,
      ease: "power3.in",
      onComplete: () => setMenu("closed"),
    });
    return () => {
      tween.kill();
    };
  }, [menu]);

  /* Scroll lock that keeps your place; see lib/smoothScroll.ts. */
  useEffect(() => {
    if (!isMenuOpen) return;
    lockScroll();
    return unlockScroll;
  }, [isMenuOpen]);

  /* Escape to close + focus trap, so the overlay is usable by keyboard. */
  useEffect(() => {
    if (!isMenuOpen) return;
    const opener = openerRef.current;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeMenu();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;

      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const t = window.setTimeout(() => {
      panelRef.current?.querySelector<HTMLElement>("button, a")?.focus();
    }, 50);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(t);
      opener?.focus();
    };
  }, [isMenuOpen, closeMenu]);

  /* Each item is a real link to a real page (that's what crawlers follow and
     what sitelinks are built from). On the homepage a plain click scrolls to
     the matching section instead; modified clicks open the page as normal. */
  const scrollToSection = useCallback(
    (section: string) => (e: React.MouseEvent) => {
      const el = document.getElementById(section);
      if (!el || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      closeMenu();
      // Let the scroll lock unwind before scrolling.
      requestAnimationFrame(() => requestAnimationFrame(() => scrollToTarget(el)));
    },
    [closeMenu],
  );

  return (
    <>
      <motion.header
        variants={{ visible: { y: 0 }, hidden: { y: "-100%" } }}
        animate={isHidden && !isMenuOpen ? "hidden" : "visible"}
        transition={{ duration: 0.35, ease: "easeInOut" }}
        className="fixed top-0 left-0 right-0 z-50 flex h-20 items-center border-b border-white/5 bg-black/90 md:bg-black/60 md:backdrop-blur-md"
      >
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6">
          {/* aria-label: on phones the name text is hidden and the logo image
              is decorative, which left this link with no accessible name. */}
          <Link href="/" aria-label="Rasmiranjan Sahoo — home" className="group flex items-center gap-4">
            <div className="relative flex h-10 w-10 overflow-hidden items-center justify-center border border-white/20 bg-white/5 transition-colors group-hover:border-emerald-500 group-hover:bg-emerald-500/10">
              <Image
                src="/logo-mark.webp"
                alt=""
                aria-hidden="true"
                fill
                sizes="40px"
                className="object-cover"
              />
            </div>
            <div className="hidden sm:flex flex-col">
              <span className="text-xs font-bold text-white tracking-widest uppercase">
                Rasmiranjan Sahoo
              </span>
              <span className="text-[10px] text-neutral-400 tracking-wider">
                Full-Stack Developer
              </span>
            </div>
          </Link>

          <nav aria-label="Main" className="hidden lg:flex items-center gap-8">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.section;
              return (
                <a
                  key={item.name}
                  href={item.href}
                  onClick={scrollToSection(item.section)}
                  aria-current={isActive ? "true" : undefined}
                  className={`text-xs font-medium tracking-widest uppercase transition-colors hover:text-white ${
                    isActive ? "text-white" : "text-neutral-400"
                  }`}
                >
                  <span className="relative">
                    {item.name}
                    {isActive && (
                      <motion.span
                        layoutId="navDot"
                        className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"
                      />
                    )}
                  </span>
                </a>
              );
            })}
            <QuickMenuButton />
            <ResumeLink className="group relative overflow-hidden bg-white px-5 py-2 text-xs font-bold uppercase tracking-wider text-black">
              <span
                aria-hidden="true"
                className="absolute inset-0 origin-bottom scale-y-0 bg-emerald-400 transition-transform duration-300 ease-out group-hover:scale-y-100"
              />
              <span className="relative">Resume</span>
            </ResumeLink>
          </nav>

          <button
            ref={openerRef}
            onClick={openMenu}
            onPointerDown={() => void loadGsap()}
            aria-label="Open menu"
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            className="group flex h-10 w-10 flex-col items-center justify-center gap-1.5 lg:hidden"
          >
            <span className="h-px w-6 bg-white transition-all group-hover:w-8 group-hover:bg-emerald-400" />
            <span className="h-px w-6 bg-white transition-all group-hover:w-4 group-hover:bg-emerald-400" />
          </button>
        </div>
      </motion.header>

      {menu !== "closed" && (
        <div
          id="mobile-menu"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          className="fixed inset-0 z-60 overflow-hidden text-white"
        >
          <div data-menu-layer="" aria-hidden="true" className="absolute inset-0 bg-emerald-400" />
          <div data-menu-layer="" aria-hidden="true" className="absolute inset-0 bg-neutral-800" />

          <div data-menu-sheet="" className="absolute inset-0 flex flex-col bg-neutral-950">
            <GrainOverlay />

            <div className="relative z-30 flex h-20 items-center justify-between border-b border-white/10 px-6">
              <span className="font-mono text-sm text-neutral-400">MENU</span>
              <button
                onClick={closeMenu}
                aria-label="Close menu"
                className="flex h-10 w-10 items-center justify-center border border-white/10 bg-white/5 hover:bg-white hover:text-black transition-colors"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="relative z-30 flex flex-1 flex-col justify-center px-6">
              <nav aria-label="Mobile" className="flex flex-col space-y-4">
                {NAV_ITEMS.map((item) => (
                  <a
                    key={item.name}
                    href={item.href}
                    onClick={scrollToSection(item.section)}
                    className="group flex items-center gap-4 text-left"
                  >
                    <span
                      data-menu-num=""
                      className="font-mono text-xs text-neutral-500 group-hover:text-emerald-500 transition-colors"
                    >
                      {item.index}
                    </span>
                    {/* The label rises out of this clip, as in Staggered Menu. */}
                    <span className="overflow-hidden py-1">
                      <span
                        data-menu-label=""
                        className="block origin-bottom-left text-5xl font-bold tracking-tighter text-neutral-300 transition-[translate,color] group-hover:translate-x-4 group-hover:text-white duration-300"
                      >
                        {item.name}
                      </span>
                    </span>
                  </a>
                ))}
              </nav>
              <MotionToggle className="mt-12 self-start" />
            </div>

            <div data-menu-foot="" className="relative z-30 flex gap-2 border-t border-white/10 p-6">
              <ResumeLink
                before={closeMenu}
                className="flex flex-1 items-center justify-center gap-2 bg-white py-4 text-sm font-bold uppercase tracking-widest text-black hover:bg-emerald-400 transition-colors"
              >
                View Resume
              </ResumeLink>
              <a
                href={RESUME.pdf}
                download={RESUME.fileName}
                aria-label="Download resume (PDF)"
                className="flex w-14 shrink-0 items-center justify-center border border-white/20 text-white transition-colors hover:border-emerald-400 hover:text-emerald-400"
              >
                <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v12m0 0l-5-5m5 5l5-5M5 20h14" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
