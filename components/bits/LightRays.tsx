'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { onMotionChange as watchMotion, reducedMotion } from '@/lib/motionPreference';

/**
 * Light rays falling from above the top edge, after React Bits' Light Rays,
 * in plain WebGL (no OGL) so it adds no dependency.
 *
 * Two fans of soft rays drift against each other, brightest near the source
 * and fading with distance. On a mouse they lean toward the cursor; on touch
 * screens they sway slowly on their own. One full-screen triangle and one
 * cheap fragment shader, drawn at a fraction of the screen's resolution
 * (the light has no fine detail) and dithered, so the dark gradient doesn't
 * band. It pauses off-screen and in background tabs, and draws a single
 * still frame with reduced motion (the device setting or the site's switch).
 *
 * Kept light for low-end devices: the light holds still while the page is
 * scrolling (the drift is slow, so a pause isn't seen, and the frames go to
 * the scroll), and on touch screens or devices with few cores or little
 * memory it draws at 30 fps and a lower resolution.
 */
export interface LightRaysProps {
  /** Ray colour. */
  color?: string;
  /** What the rays fall on; the canvas is opaque. */
  background?: string;
  speed?: number;
  /** Width of the fan: higher spreads the light wider. */
  spread?: number;
  /** How far the rays reach, as a fraction of the larger screen side. */
  length?: number;
  intensity?: number;
  /** Wobble of the rays' angles over time. */
  distortion?: number;
  followMouse?: boolean;
  /** How far the rays turn toward the cursor, 0–1. */
  mouseInfluence?: number;
  /** Fraction of the CSS-pixel size the canvas renders at. */
  quality?: number;
  dpr?: number;
  /** Where the light comes from, as fractions of the width and height (y below 0 is above the top edge). */
  origin?: readonly [number, number];
  /** Where the rays point at rest, as fractions of the width and height. */
  target?: readonly [number, number];
  className?: string;
}

const TOP_CENTRE = [0.5, -0.18] as const;
const STRAIGHT_DOWN = [0.5, 1] as const;

type Settings = Required<Omit<LightRaysProps, 'className'>>;

const VERTEX = `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uOrigin;
uniform vec2 uDir;
uniform vec3 uColor;
uniform vec3 uBase;
uniform float uSpread;
uniform float uLength;
uniform float uIntensity;
uniform float uDistortion;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float ray(vec2 coord, float seedA, float seedB, float speed) {
  vec2 toCoord = coord - uOrigin;
  float dist = length(toCoord);
  float angle = dot(toCoord / max(dist, 0.0001), uDir);
  angle += uDistortion * sin(uTime * 2.0 + dist * 0.01) * 0.2;
  float fan = pow(max(angle, 0.0), 1.0 / max(uSpread, 0.001));
  float reach = uLength * max(uRes.x, uRes.y);
  float falloff = clamp((reach - dist) / reach, 0.0, 1.0);
  // Rays are spaced by angle, not its cosine (which barely changes near the
  // centre), so a narrow phone screen still crosses several of them.
  float theta = acos(clamp(angle, -1.0, 1.0));
  float stripes = clamp(
    0.45 + 0.15 * sin(theta * seedA * 0.5 + uTime * speed) +
    0.3 + 0.2 * cos(-theta * seedB * 0.5 + uTime * speed),
    0.0, 1.0);
  // Squared, so the gaps between rays go dark and each ray reads on its own.
  return stripes * stripes * falloff * fan;
}

void main() {
  // y down, like the CSS pixels the origin is given in.
  vec2 coord = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float light = ray(coord, 36.2214, 21.11349, 1.5) * 0.5
              + ray(coord, 22.3991, 18.0234, 1.1) * 0.4;
  light *= 0.2 + 0.8 * (1.0 - coord.y / uRes.y);
  vec3 col = uBase + uColor * light * uIntensity;
  // Half a step of dither: smooth light on near-black bands in 8 bits.
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export default function LightRays({
  color = '#34d399',
  background = '#0a0a0a',
  speed = 1,
  spread = 0.8,
  length = 1.1,
  intensity = 0.55,
  distortion = 0.05,
  followMouse = true,
  mouseInfluence = 0.15,
  quality = 0.6,
  dpr = 1,
  origin = TOP_CENTRE,
  target = STRAIGHT_DOWN,
  className = '',
}: LightRaysProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<Settings>({
    color, background, speed, spread, length, intensity, distortion, followMouse, mouseInfluence, quality, dpr, origin, target,
  });
  useLayoutEffect(() => {
    settingsRef.current = {
      color, background, speed, spread, length, intensity, distortion, followMouse, mouseInfluence, quality, dpr, origin, target,
    };
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'absolute inset-0 h-full w-full opacity-0 transition-opacity duration-[1400ms] ease-out';
    container.appendChild(canvas);

    const options = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'low-power' as const };
    const gl = (canvas.getContext('webgl2', options) ?? canvas.getContext('webgl', options)) as WebGLRenderingContext | null;
    if (!gl) {
      canvas.remove();
      return;
    }

    /*
     * Compile and link without asking for the result straight away: with
     * KHR_parallel_shader_compile the driver does it off the main thread and
     * we poll until it's done, instead of blocking first paint.
     */
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    const shader = (type: number, source: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return s;
    };
    const vertex = shader(gl.VERTEX_SHADER, VERTEX);
    const fragment = shader(gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram()!;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, 'aPosition');
    gl.linkProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    let uniforms: Record<string, WebGLUniformLocation | null> | null = null;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const nav = navigator as Navigator & { deviceMemory?: number };
    const lowEnd = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
    const throttled = lowEnd || !finePointer.matches;
    const minFrame = throttled ? 1000 / 30 - 2 : 0;
    const resolution = lowEnd ? 0.65 : 1;
    let scrolling = false;
    let scrollTimer = 0;
    let lastDraw = 0;

    let width = 1;
    let height = 1;
    let raf = 0;
    let poll = 0;
    let last = 0;
    let time = 8; // a pleasant spread of rays for the still frame
    let visible = true;
    let shown = false;
    let stopWatchingMotion = () => {};
    // Where the rays aim, in CSS pixels of the container; eased toward the target.
    const aim = { x: 0, y: 0, tx: 0, ty: 0, pointer: false, ready: false };

    const resize = () => {
      const s = settingsRef.current;
      const scale = Math.min(window.devicePixelRatio || 1, s.dpr) * s.quality * resolution;
      width = container.clientWidth;
      height = container.clientHeight;
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (!aim.ready) {
        aim.x = aim.tx = width * s.target[0];
        aim.y = aim.ty = height * s.target[1];
        aim.ready = true;
      }
      if (!raf) draw();
    };

    const draw = () => {
      if (!uniforms) return;
      const s = settingsRef.current;
      const k = canvas.width / Math.max(width, 1);
      const ox = width * s.origin[0];
      const oy = height * s.origin[1];
      // Toward the resting target (straight down by default), turned part of
      // the way toward the aim point.
      let dx = width * s.target[0] - ox;
      let dy = height * s.target[1] - oy;
      const tl = Math.hypot(dx, dy) || 1;
      dx /= tl;
      dy /= tl;
      const influence = s.followMouse ? s.mouseInfluence : 0;
      if (influence > 0) {
        const mx = aim.x - ox;
        const my = aim.y - oy;
        const ml = Math.hypot(mx, my) || 1;
        dx = dx * (1 - influence) + (mx / ml) * influence;
        dy = dy * (1 - influence) + (my / ml) * influence;
        const dl = Math.hypot(dx, dy) || 1;
        dx /= dl;
        dy /= dl;
      }
      gl.useProgram(program);
      gl.uniform2f(uniforms.uRes, canvas.width, canvas.height);
      gl.uniform1f(uniforms.uTime, time);
      gl.uniform2f(uniforms.uOrigin, ox * k, oy * k);
      gl.uniform2f(uniforms.uDir, dx, dy);
      gl.uniform3fv(uniforms.uColor, hexToRgb(s.color));
      gl.uniform3fv(uniforms.uBase, hexToRgb(s.background));
      gl.uniform1f(uniforms.uSpread, s.spread);
      gl.uniform1f(uniforms.uLength, s.length);
      gl.uniform1f(uniforms.uIntensity, s.intensity);
      gl.uniform1f(uniforms.uDistortion, s.distortion);
      gl.enableVertexAttribArray(0);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!shown) {
        shown = true;
        canvas.style.opacity = '1';
      }
    };

    const frame = (now: number) => {
      raf = 0;
      if (now - lastDraw < minFrame) {
        wake();
        return;
      }
      lastDraw = now;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      const s = settingsRef.current;
      time += dt * s.speed;
      // No mouse (touch, or the cursor is elsewhere): drift slowly side to side.
      if (!aim.pointer) {
        aim.tx = width * (s.target[0] + 0.22 * Math.sin(time * 0.18));
        aim.ty = height * s.target[1];
      }
      const ease = 1 - Math.exp(-dt * 3);
      aim.x += (aim.tx - aim.x) * ease;
      aim.y += (aim.ty - aim.y) * ease;
      draw();
      wake();
    };

    const wake = () => {
      if (!raf && uniforms && visible && !scrolling && !document.hidden && !reducedMotion()) {
        raf = requestAnimationFrame(frame);
      }
    };
    const sleep = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    };

    const onPointer = (e: PointerEvent) => {
      if (!finePointer.matches || e.pointerType !== 'mouse') return;
      const r = container.getBoundingClientRect();
      const inside = e.clientY >= r.top && e.clientY <= r.bottom;
      aim.pointer = inside;
      if (inside) {
        aim.tx = e.clientX - r.left;
        aim.ty = e.clientY - r.top;
      }
    };
    const onLeave = () => {
      aim.pointer = false;
    };
    // Hold the light still while the page scrolls; pick up 150ms after it stops.
    const onScroll = () => {
      if (!scrolling) {
        scrolling = true;
        sleep();
      }
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        scrolling = false;
        wake();
      }, 150);
    };

    const ro = new ResizeObserver(resize);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else sleep();
    });
    const onVisibility = () => (document.hidden ? sleep() : wake());
    const onMotionChange = () => (reducedMotion() ? (sleep(), draw()) : wake());
    const onLost = (e: Event) => {
      e.preventDefault();
      sleep();
      uniforms = null;
      canvas.style.opacity = '0';
    };

    const ready = () => {
      if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
        poll = window.setTimeout(ready, 16);
        return;
      }
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        canvas.remove();
        return;
      }
      uniforms = {};
      for (const name of ['uRes', 'uTime', 'uOrigin', 'uDir', 'uColor', 'uBase', 'uSpread', 'uLength', 'uIntensity', 'uDistortion']) {
        uniforms[name] = gl.getUniformLocation(program, name);
      }
      ro.observe(container);
      io.observe(container);
      window.addEventListener('pointermove', onPointer, { passive: true });
      window.addEventListener('scroll', onScroll, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave);
      document.addEventListener('visibilitychange', onVisibility);
      stopWatchingMotion = watchMotion(onMotionChange);
      canvas.addEventListener('webglcontextlost', onLost);
      resize();
      wake();
    };
    ready();

    return () => {
      sleep();
      window.clearTimeout(poll);
      window.clearTimeout(scrollTimer);
      window.removeEventListener('scroll', onScroll);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onPointer);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      stopWatchingMotion();
      canvas.removeEventListener('webglcontextlost', onLost);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    };
  }, []);

  return <div ref={containerRef} aria-hidden="true" className={`absolute inset-0 ${className}`.trim()} />;
}
