/**
 * Runs the page's animation setups one at a time, nearest the viewport first,
 * with a break between them for the browser to paint and handle input.
 *
 * Every GSAP setup (lib/useLazyGsap.ts) waits for the same two things, GSAP
 * itself and the web fonts, so they used to run back to back in one task:
 * about 35 on the homepage, each splitting text or measuring the page. On a
 * mid-range phone that was well over a second in which nothing could paint
 * or scroll. Queued, each one gets a task of its own.
 *
 * whenSetupsSettled() resolves once the queue has emptied. Smooth scrolling
 * and the hero's WebGL light wait for it, so while the page is still busy it
 * scrolls natively, off the main thread.
 */

type Job = { el: Element; run: () => void };

const queue: Job[] = [];
let draining = false;
let waiters: (() => void)[] = [];

/** A fresh task, ahead of other queued work where the browser supports it. */
function nextTask() {
  const s = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  return s?.yield ? s.yield() : new Promise<void>((resolve) => setTimeout(resolve, 0));
}

/** How far an element is from the viewport, in px; 0 when it is on screen. */
function distance(el: Element) {
  const r = el.getBoundingClientRect();
  if (r.bottom < 0) return -r.bottom;
  if (r.top > window.innerHeight) return r.top - window.innerHeight;
  return 0;
}

async function drain() {
  while (queue.length) {
    // Picked afresh each time: the visitor may have scrolled since.
    let best = 0;
    let bestDistance = Infinity;
    queue.forEach((job, i) => {
      const d = distance(job.el);
      if (d < bestDistance) [best, bestDistance] = [i, d];
    });
    const [job] = queue.splice(best, 1);
    try {
      job.run();
    } catch (error) {
      // Report it without stopping the setups after it.
      setTimeout(() => {
        throw error;
      });
    }
    await nextTask();
  }
  draining = false;
  const settled = waiters;
  waiters = [];
  settled.forEach((resolve) => resolve());
}

/** Queues a setup for `el`. Returns a function that drops it if it hasn't run. */
export function enqueueSetup(el: Element, run: () => void) {
  const job = { el, run };
  queue.push(job);
  if (!draining) {
    draining = true;
    // A task later, so every setup resolved in the same burst is queued and
    // the nearest can go first.
    setTimeout(drain, 0);
  }
  return () => {
    const i = queue.indexOf(job);
    if (i >= 0) queue.splice(i, 1);
  };
}

/** Resolves once every queued setup has run (at once if none are waiting). */
export function whenSetupsSettled(): Promise<void> {
  return new Promise((resolve) => {
    // A task later, so setups resolving in the current burst count too.
    setTimeout(() => (draining ? waiters.push(resolve) : resolve()), 0);
  });
}
