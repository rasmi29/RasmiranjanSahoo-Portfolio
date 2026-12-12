import { useSyncExternalStore } from "react";
import { MOTION_KEY as KEY } from "@/lib/motionScript";

/**
 * Whether the site should hold still: the device's prefers-reduced-motion
 * setting, or the visitor's own "Reduce motion" switch (footer, phone menu,
 * Ctrl+K menu), which is remembered in localStorage.
 *
 * Use these instead of matchMedia("(prefers-reduced-motion: reduce)") so the
 * switch reaches every effect. The switch only adds stillness: when the device
 * already asks for reduced motion it shows as on and can't be turned off.
 *
 * With the switch on, <html data-motion="reduce"> is set: before the first
 * paint by MOTION_SCRIPT (lib/motionScript.ts), and here when it changes.
 */

const QUERY = "(prefers-reduced-motion: reduce)";

const listeners = new Set<() => void>();
let mediaListening = false;

/** True when the device itself asks for reduced motion. */
export function systemReducesMotion() {
  return typeof window !== "undefined" && window.matchMedia(QUERY).matches;
}

/** True when the visitor has turned on the site's own switch. */
export function switchReducesMotion() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

/** Should the site hold still right now? */
export function reducedMotion() {
  return systemReducesMotion() || switchReducesMotion();
}

/** Turns the site's switch on or off, for this visit and the next ones. */
export function setReduceMotion(on: boolean) {
  try {
    if (on) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {}
  if (on) document.documentElement.dataset.motion = "reduce";
  else delete document.documentElement.dataset.motion;
  listeners.forEach((listener) => listener());
}

/** Calls `listener` whenever the answer may have changed. Returns an unsubscribe. */
export function onMotionChange(listener: () => void) {
  if (!mediaListening && typeof window !== "undefined") {
    mediaListening = true;
    window.matchMedia(QUERY).addEventListener("change", () => listeners.forEach((l) => l()));
    // Another tab flipped the switch.
    window.addEventListener("storage", (e) => {
      if (e.key !== KEY) return;
      if (switchReducesMotion()) document.documentElement.dataset.motion = "reduce";
      else delete document.documentElement.dataset.motion;
      listeners.forEach((l) => l());
    });
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * For animation logic: re-renders when the answer changes, and is right from
 * the first render in the browser, hydration included (false on the server),
 * as framer-motion's useReducedMotion was. So a count-up that holds still
 * never first resets its number for an animation that won't run. Don't use
 * it to choose markup: that would differ from the server's HTML.
 */
export function useReducedMotionPref() {
  return useSyncExternalStore(onMotionChange, reducedMotion, reducedMotion);
}

/**
 * For the switch itself: is it on, and is the device holding it on? Off while
 * hydrating, to match the server's HTML, then the real state.
 */
export function useMotionSwitch() {
  const on = useSyncExternalStore(onMotionChange, reducedMotion, () => false);
  const locked = useSyncExternalStore(onMotionChange, systemReducesMotion, () => false);
  return { on, locked, toggle: () => setReduceMotion(!switchReducesMotion()) };
}
