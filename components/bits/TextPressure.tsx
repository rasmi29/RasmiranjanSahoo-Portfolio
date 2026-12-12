'use client';

/*
 * React Bits' Text Pressure (ported from codepen.io/JuanFuentes/full/rgXKGQ),
 * adapted for the footer signature. Letters near the cursor grow heavier,
 * wider and green. Local changes:
 * - several centred lines that share one size. Each line is a fixed-width
 *   row as wide as its letters at full pressure, with the letters spread
 *   across it (as the original's flex mode does), so the name can never
 *   overflow and its ends stay put while letters swell; the longest row
 *   fills `fill` of the width;
 * - axis ranges are props, to match the font (Mona Sans: width 75-125,
 *   weight 200-900), and the font comes from the caller (self-hosted), not
 *   an @import from Google Fonts;
 * - a plain aria-hidden <div>, not an <h1>: it is decoration, and the page
 *   already has its heading;
 * - with no cursor over it, a slow wave of weight travels along the letters
 *   (the original's idle "wave"), so it is alive on touch screens too;
 * - under prefers-reduced-motion it renders once, at a steady weight;
 * - click ripples and italics are left out.
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { reducedMotion, useReducedMotionPref } from '@/lib/motionPreference';

interface TextPressureProps {
  lines: string[];
  fontFamily: string;
  /** Width axis at rest and at full pressure. */
  wdth?: [number, number];
  /** Weight axis at rest and at full pressure. */
  wght?: [number, number];
  /** Reach of the cursor, as a share of the text's width. */
  radius?: number;
  /** 0 follows the cursor exactly; higher trails it. */
  smoothing?: number;
  idleSpeed?: number;
  textColor?: string;
  pressureColor?: string;
  /** Share of the width the longest line fills, at full pressure. */
  fill?: number;
  className?: string;
}

interface Point {
  x: number;
  y: number;
}

const WAVE_PERIOD = 3.2;
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const lerp = ([a, b]: [number, number], t: number) => a + (b - a) * t;
const settingsAt = (wdth: [number, number], wght: [number, number], p: number) =>
  `'wght' ${Math.round(lerp(wght, p))}, 'wdth' ${Math.round(lerp(wdth, p))}`;

const TextPressure = ({
  lines,
  fontFamily,
  wdth = [75, 125],
  wght = [200, 900],
  radius = 0.35,
  smoothing = 0.35,
  idleSpeed = 1,
  textColor = 'currentColor',
  pressureColor = '',
  fill = 0.96,
  className = ''
}: TextPressureProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const spansRef = useRef<(HTMLSpanElement | null)[]>([]);
  const [fontSize, setFontSize] = useState<number | null>(null);
  /** Each row's width at full pressure, in em: set once the font has loaded. */
  const [rowEm, setRowEm] = useState<number[] | null>(null);
  const optionsRef = useRef({ wdth, wght, radius, smoothing, idleSpeed, textColor, pressureColor, fill });
  useLayoutEffect(() => {
    optionsRef.current = { wdth, wght, radius, smoothing, idleSpeed, textColor, pressureColor, fill };
  });

  let index = 0;
  const rows = lines.map(line => Array.from(line).map(char => ({ char, i: index++ })));
  const text = lines.join('');

  /* Fit: measure every row with all its letters at full pressure, then size
     the text so the widest of them fills `fill` of the width. */
  useLayoutEffect(() => {
    const container = containerRef.current;
    const title = titleRef.current;
    if (!container || !title) return;
    let em: number[] = [];

    const measure = () => {
      const { wdth: w, wght: g } = optionsRef.current;
      const spans = spansRef.current.filter((s): s is HTMLSpanElement => Boolean(s));
      const saved = spans.map(s => s.style.fontVariationSettings);
      spans.forEach(s => (s.style.fontVariationSettings = settingsAt(w, g, 1)));
      const size = parseFloat(getComputedStyle(title).fontSize);
      em = Array.from(title.children).map(
        row =>
          Array.from(row.children).reduce((sum, el) => sum + (el as HTMLElement).getBoundingClientRect().width, 0) / size
      );
      spans.forEach((s, i) => (s.style.fontVariationSettings = saved[i]));
      setRowEm(prev => (prev && prev.every((v, i) => Math.abs(v - em[i]) < 0.001) ? prev : em));
    };
    const fit = () => {
      const widest = Math.max(...em);
      if (widest > 0) setFontSize(Math.floor((container.clientWidth * optionsRef.current.fill) / widest));
    };

    // Measure again whenever the size or the fonts change: a first measure
    // can land before the font has arrived. load() is given the name's own
    // letters, since it otherwise tests a space, which a letters-only subset
    // doesn't have, and resolves before the font is in.
    const refit = () => {
      measure();
      fit();
    };
    refit();
    const observer = new ResizeObserver(refit);
    observer.observe(container);
    document.fonts?.load(`100px ${fontFamily}`, text).then(refit, () => {});
    document.fonts?.addEventListener('loadingdone', refit);
    return () => {
      observer.disconnect();
      document.fonts?.removeEventListener('loadingdone', refit);
    };
  }, [fontFamily, text]);

  const motion = useReducedMotionPref();
  useEffect(() => {
    const container = containerRef.current;
    const title = titleRef.current;
    if (!container || !title) return;
    const spans = spansRef.current;

    if (reducedMotion()) {
      const { wdth: w, wght: g } = optionsRef.current;
      spans.forEach(span => span && (span.style.fontVariationSettings = settingsAt(w, g, 0.55)));
      return;
    }

    const mouse: Point = { x: 0, y: 0 };
    const cursor = { x: 0, y: 0, seen: false };
    const applied: string[] = [];
    let visible = false;
    let rafId = 0;
    let last = 0;
    let clock = 0;
    let engage = 0;

    const tick = (now: number) => {
      rafId = 0;
      const elapsed = last ? Math.min(now - last, 64) : 1000 / 60;
      last = now;
      const o = optionsRef.current;

      const box = container.getBoundingClientRect();
      const inside = cursor.seen && cursor.x >= box.left && cursor.x <= box.right && cursor.y >= box.top && cursor.y <= box.bottom;
      // The pressure point starts where the cursor enters, not mid-air.
      if (inside && engage === 0) {
        mouse.x = cursor.x;
        mouse.y = cursor.y;
      }
      const lag = 1000 * o.smoothing * o.smoothing;
      const follow = lag > 1 ? 1 - Math.exp(-elapsed / lag) : 1;
      mouse.x += (cursor.x - mouse.x) * follow;
      mouse.y += (cursor.y - mouse.y) * follow;

      const present = inside ? 1 : 0;
      engage += (present - engage) * (1 - Math.exp(-elapsed / 320));
      if (Math.abs(present - engage) < 0.002) engage = present;
      if (engage < 1) clock += (elapsed / 1000) * o.idleSpeed;

      const titleRect = title.getBoundingClientRect();
      const maxDist = Math.max(titleRect.width * o.radius, 1);
      const spread = Math.max(o.radius * 2, 0.2);

      // Measure every letter first, then write: each write changes a letter's
      // width, so measuring between writes forced a layout per letter.
      const rects = spans.map((span) => span?.getBoundingClientRect());
      spans.forEach((span, i) => {
        const rect = rects[i];
        if (!span || !rect) return;
        const cx = rect.x + rect.width / 2;
        const cy = rect.y + rect.height / 2;
        const near = clamp01(1 - Math.hypot(mouse.x - cx, mouse.y - cy) / maxDist);
        const position = (cx - titleRect.left) / Math.max(titleRect.width, 1);
        const crest = 0.5 + 0.5 * Math.cos(Math.PI * 2 * (position / spread - clock / WAVE_PERIOD));
        const resting = crest * crest * 0.85;
        const pressure = resting + (near - resting) * engage;

        const settings = settingsAt(o.wdth, o.wght, pressure);
        const tint = Math.round((1 - (1 - pressure) * (1 - pressure)) * 100);
        const color = o.pressureColor ? `color-mix(in oklab, ${o.pressureColor} ${tint}%, ${o.textColor})` : '';
        const key = settings + color;
        if (applied[i] !== key) {
          span.style.fontVariationSettings = settings;
          span.style.color = color;
          applied[i] = key;
        }
      });

      if (visible && !scrolling && !document.hidden) rafId = requestAnimationFrame(tick);
      else last = 0;
    };

    const wake = () => {
      if (!rafId && visible && !scrolling && !document.hidden) rafId = requestAnimationFrame(tick);
    };
    // The wave holds still while the page scrolls, so the frames go to the
    // scroll; it picks up 150ms after scrolling stops.
    let scrolling = false;
    let scrollTimer = 0;
    const onScroll = () => {
      scrolling = true;
      cancelAnimationFrame(rafId);
      rafId = 0;
      last = 0;
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        scrolling = false;
        wake();
      }, 150);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const track = (x: number, y: number) => {
      cursor.x = x;
      cursor.y = y;
      cursor.seen = true;
    };
    const onMouse = (e: MouseEvent) => track(e.clientX, e.clientY);
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) track(t.clientX, t.clientY);
    };
    const onLeave = () => {
      cursor.seen = false;
    };

    window.addEventListener('mousemove', onMouse, { passive: true });
    window.addEventListener('touchstart', onTouch, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    window.addEventListener('touchend', onLeave);
    window.addEventListener('touchcancel', onLeave);
    document.documentElement.addEventListener('mouseleave', onLeave);
    document.addEventListener('visibilitychange', wake);

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    observer.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(scrollTimer);
      window.removeEventListener('scroll', onScroll);
      observer.disconnect();
      window.removeEventListener('mousemove', onMouse);
      window.removeEventListener('touchstart', onTouch);
      window.removeEventListener('touchmove', onTouch);
      window.removeEventListener('touchend', onLeave);
      window.removeEventListener('touchcancel', onLeave);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [motion]);

  return (
    <div ref={containerRef} aria-hidden="true" className={`relative w-full select-none ${className}`.trim()}>
      <div
        ref={titleRef}
        className="m-0 text-center uppercase leading-[0.86]"
        style={{ fontFamily, color: textColor, ...(fontSize ? { fontSize } : {}) }}
      >
        {rows.map((row, r) => (
          <div
            key={r}
            className={`whitespace-nowrap ${rowEm ? 'mx-auto flex justify-between' : ''}`}
            style={rowEm ? { width: `${rowEm[r]}em` } : undefined}
          >
            {row.map(({ char, i }) => (
              <span
                key={i}
                ref={el => {
                  spansRef.current[i] = el;
                }}
                // transition-none: the site's reduced-motion rule gives every element a
                // 0.01ms transition, and a transition would make the fit read the
                // letters' widths from before the change.
                className="inline-block transition-none"
                style={{ fontVariationSettings: settingsAt(wdth, wght, 0) }}
              >
                {char}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export default TextPressure;
