"use client";

import { useEffect, useState, useRef } from "react";
import { reducedMotion } from "@/lib/motionPreference";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useTransform,
  animate,
  type MotionValue,
} from "framer-motion";
import GrainOverlay from "@/components/ui/GrainOverlay";

// --- CONSTANTS ---
/** Length of the first-visit intro. */
const INTRO_SECONDS = 1.2;

const LOG_MESSAGES = [
  "Initializing core modules...",
  "Loading shader kernels...",
  "Hydrating React components...",
  "Optimizing vector assets...",
  "Establishing secure connection...",
  "Rendering virtual DOM...",
  "System checks passed...",
  "Welcome, User."
];

// --- COMPONENTS ---

// Optimized Counter Component (Updates DOM directly, no re-renders)
const Counter = ({ value }: { value: MotionValue<number> }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Subscribe to motion value changes
    const unsubscribe = value.on("change", (latest: number) => {
      if (ref.current) {
        ref.current.textContent = Math.round(latest).toString();
      }
    });
    return () => unsubscribe();
  }, [value]);

  return (
    <div 
      ref={ref} 
      className="text-[15vw] md:text-[12vw] leading-[0.8] font-bold tracking-tighter text-white tabular-nums"
    >
      0
    </div>
  );
};

export default function PageLoader() {
  const [isLoading, setIsLoading] = useState(true);
  /** Repeat visit or reduced motion: leave instantly, no slide-out. */
  const [skip, setSkip] = useState(false);
  /** True once this visit is confirmed to play the intro; keeps the loader
      visible through its exit (CSS hides `.page-loader` otherwise). */
  const [playing, setPlaying] = useState(false);
  const [currentLogIndex, setCurrentLogIndex] = useState(0);

  // Motion values for animations (bypasses React state)
  const progress = useMotionValue(0);
  const scaleX = useTransform(progress, [0, 100], [0, 1]);

  useEffect(() => {
    // The intro plays once per browser session. It used to hold every visit
    // for 3.3 s (2.5 s count + 0.8 s exit), which is where visitors bounced.
    //
    // On a full page load the inline script in app/page.tsx has already
    // decided ("play" / "skip"). On a client-side navigation back to the
    // homepage that script does not run, so decide here the same way.
    const html = document.documentElement;
    let mode = html.dataset.intro;
    if (mode !== "play" && mode !== "skip") {
      let seen = false;
      try {
        seen = sessionStorage.getItem("intro-seen") === "1";
        sessionStorage.setItem("intro-seen", "1");
      } catch {
        // Storage blocked — just play it.
      }
      mode = seen || reducedMotion() ? "skip" : "play";
      html.dataset.intro = mode;
    }
    /** Lets the hero's paused CSS entrance run (globals.css). */
    const release = () => {
      html.dataset.intro = "done";
    };

    if (mode === "skip") {
      // Nothing to release: "skip" already lets the hero run, and changing an
      // attribute on <html> restyles the page just as it finishes loading.
      const frame = requestAnimationFrame(() => {
        setSkip(true);
        setIsLoading(false);
      });
      return () => cancelAnimationFrame(frame);
    }

    const playFrame = requestAnimationFrame(() => setPlaying(true));

    // 1. Lock Body Scroll
    document.body.style.overflow = "hidden";

    // 2. Animate Progress (0 -> 100)
    // using framer's 'animate' helper is much more performant than setInterval
    const controls = animate(progress, 100, {
      duration: INTRO_SECONDS,
      ease: "easeInOut",
      onComplete: () => {
        // The hero starts its entrance as the curtain starts to lift.
        release();
        setIsLoading(false);
        document.body.style.overflow = "unset";
      }
    });

    // 3. Log Message Timer (Separate low-frequency timer)
    // We only update this a few times, so React state is fine here
    const logInterval = setInterval(() => {
      setCurrentLogIndex((prev) => (prev + 1) % LOG_MESSAGES.length);
    }, (INTRO_SECONDS * 1000) / LOG_MESSAGES.length);

    return () => {
      cancelAnimationFrame(playFrame);
      controls.stop();
      clearInterval(logInterval);
      document.body.style.overflow = "unset";
      // Unmounted mid-intro (navigated away): never leave the hero paused.
      release();
    };
  }, [progress]);

  return (
    <AnimatePresence mode="wait">
      {isLoading && (
        <motion.div
          initial={{ y: 0 }}
          exit={
            skip
              ? { opacity: 0, transition: { duration: 0 } }
              : { y: "-100%", transition: { duration: 0.6, ease: [0.76, 0, 0.24, 1] } }
          }
          role="status"
          aria-live="polite"
          aria-label="Loading"
          // `page-loader` keeps it display:none unless <html data-intro="play">.
          className={`page-loader ${playing ? "is-playing" : ""} fixed inset-0 z-9999 flex flex-col justify-between bg-neutral-950 text-white px-6 py-8 md:px-12 md:py-12`}
        >
          <GrainOverlay />
          
          {/* Top Bar */}
          <div className="relative z-10 flex justify-between items-start font-mono text-xs text-neutral-400 uppercase tracking-widest">
            <div className="flex flex-col gap-1">
                <span>System Status:</span>
                <span className="text-emerald-500 animate-pulse">Booting Sequence</span>
            </div>
            <span>v2.0.0</span>
          </div>

          {/* Center Content: Log Messages */}
          <div className="relative z-10 w-full max-w-md">
            <div className="h-px w-full bg-white/10 mb-4" />
            <div className="font-mono text-xs md:text-sm h-6 overflow-hidden text-neutral-400 flex items-center">
               <AnimatePresence mode="wait">
                 <motion.span
                   key={currentLogIndex}
                   initial={{ opacity: 0, y: 10 }}
                   animate={{ opacity: 1, y: 0 }}
                   exit={{ opacity: 0, y: -10 }}
                   transition={{ duration: 0.2 }}
                 >
                   {`> ${LOG_MESSAGES[currentLogIndex]}`}
                 </motion.span>
               </AnimatePresence>
            </div>
          </div>

          {/* Bottom Bar: Big Counter */}
          <div className="relative z-10 flex justify-between items-end">
             {/* Name Reveal */}
             {/* Was an <h1>. The page's real heading lives in the hero;
                 a loading screen must not compete with it. */}
             <div className="hidden md:block">
                <p className="text-xl font-bold tracking-tighter text-white">
                    RASMIRANJAN SAHOO
                </p>
                <p className="text-xs text-neutral-400 font-mono mt-1">
                    FULL-STACK DEVELOPER
                </p>
             </div>

             {/* Percentage */}
             <div className="flex flex-col items-end w-full md:w-auto">
                <Counter value={progress} />
                
                {/* Progress Bar - GPU Accelerated */}
                <div className="mt-2 h-1 w-full bg-white/10 overflow-hidden">
                    <motion.div 
                        className="h-full bg-emerald-500 origin-left"
                        style={{ scaleX }}
                    />
                </div>
             </div>
          </div>

        </motion.div>
      )}
    </AnimatePresence>
  );
}