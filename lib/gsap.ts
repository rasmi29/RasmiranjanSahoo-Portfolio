import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CustomEase } from "gsap/CustomEase";
import { useGSAP } from "@gsap/react";
import { DUR, EASE } from "@/lib/motion";

/**
 * GSAP, set up once. Import gsap, ScrollTrigger and useGSAP from here rather
 * than from the packages, so the plugins are always registered and GSAP uses
 * the same motion vocabulary as the framer-motion code (lib/motion.ts):
 *   ease: "site.out"   — the default, fast start and long settle
 *   ease: "site.inOut" — things that leave and return
 */

/** A cubic-bezier from lib/motion.ts as a CustomEase path. */
const bezier = ([a, b, c, d]: readonly number[]) => `M0,0 C${a},${b} ${c},${d} 1,1`;

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, CustomEase, useGSAP);
  CustomEase.create("site.out", bezier(EASE.out));
  CustomEase.create("site.inOut", bezier(EASE.inOut));
  gsap.defaults({ ease: "site.out", duration: DUR.slow });
}

export { gsap, ScrollTrigger, useGSAP };
