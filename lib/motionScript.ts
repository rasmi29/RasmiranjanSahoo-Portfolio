/**
 * The <head> half of the "Reduce motion" switch (lib/motionPreference.ts),
 * kept free of React so the server-rendered layout can import it.
 */

/** localStorage key for the switch: "1" when it is on. */
export const MOTION_KEY = "reduce-motion";

/**
 * Runs before the page paints and marks <html data-motion="reduce"> when the
 * switch is on, so the CSS entrances and marquees in globals.css stay still
 * from the first frame (the device setting is covered there by its media query).
 */
export const MOTION_SCRIPT = `(function(){try{if(localStorage.getItem("${MOTION_KEY}")==="1")document.documentElement.dataset.motion="reduce"}catch(e){}})();`;
