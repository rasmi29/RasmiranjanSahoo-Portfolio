"use client";

import { useEffect, useRef } from "react";
import { onMotionChange, reducedMotion } from "@/lib/motionPreference";
import { PROJECT_COLORS, recap } from "@/lib/recap";

/**
 * The hero's galaxy: one dot for every commit of the year. Each product is a
 * spiral arm, and the year runs from the centre (January) to the rim
 * (December), so the busy months show as dense bright stretches of an arm.
 *
 * three.js is loaded after the page has painted. The canvas stops drawing
 * while it is off screen, runs at 30fps with fewer pixels on touch and
 * low-end devices, and under reduced motion it draws one still frame.
 */
const VERT = /* glsl */ `
  attribute vec3 color;
  attribute float size;
  attribute float delay;
  uniform float uTime;
  uniform float uProgress;
  uniform float uPixel;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float t = clamp((uProgress - delay) / 0.5, 0.0, 1.0);
    float e = 1.0 - pow(1.0 - t, 3.0);
    vec3 p = position * e;
    p.y += sin(uTime * 0.6 + position.x * 3.0) * 0.012;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = size * uPixel * (2.4 / -mv.z);
    vColor = color;
    vAlpha = e;
  }
`;
const FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor * (0.55 + core), core * core * vAlpha);
  }
`;

/** A seeded random, so the galaxy is the same shape on every visit. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export default function CommitGalaxy({ className = "" }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup = () => {};

    import("three").then((THREE) => {
      if (disposed) return;
      const lowEnd = matchMedia("(pointer: coarse)").matches || (navigator.hardwareConcurrency ?? 8) <= 4;
      const dpr = Math.min(window.devicePixelRatio || 1, lowEnd ? 1 : 1.75);

      const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "low-power" });
      renderer.setPixelRatio(dpr);
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.setAttribute("aria-hidden", "true");
      renderer.domElement.className = "absolute inset-0 h-full w-full";
      host.append(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 50);
      camera.position.set(0, 1.25, 2.35);
      camera.lookAt(0, 0, 0);

      // One point per commit: day d of project p, n times.
      const rand = rng(2026);
      const pos: number[] = [];
      const col: number[] = [];
      const size: number[] = [];
      const delay: number[] = [];
      const arms = PROJECT_COLORS.length;
      const colors = PROJECT_COLORS.map((c) => new THREE.Color(c));
      recap.daily.forEach((row, d) => {
        row.forEach((n, p) => {
          for (let k = 0; k < n; k++) {
            const r = 0.16 + 0.84 * ((d + rand()) / recap.days);
            const spread = 0.22 + r * 0.3;
            const a = (p / arms) * Math.PI * 2 + r * 4.2 + (rand() - 0.5) * spread;
            const rr = r + (rand() - 0.5) * 0.045;
            pos.push(Math.cos(a) * rr, (rand() - 0.5) * 0.06 * (1.2 - r), Math.sin(a) * rr);
            const c = colors[p];
            col.push(c.r, c.g, c.b);
            size.push(1.3 + rand() * 2.2 + (n > 8 ? 1 : 0));
            delay.push(r * 0.45 + rand() * 0.05);
          }
        });
      });
      // A faint dust of background stars, not data.
      for (let k = 0; k < 900; k++) {
        const r = 1.1 + rand() * 2.4;
        const a = rand() * Math.PI * 2;
        pos.push(Math.cos(a) * r, (rand() - 0.5) * 1.6, Math.sin(a) * r);
        col.push(0.35, 0.4, 0.42);
        size.push(0.5 + rand() * 0.7);
        delay.push(rand() * 0.4);
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      geo.setAttribute("size", new THREE.Float32BufferAttribute(size, 1));
      geo.setAttribute("delay", new THREE.Float32BufferAttribute(delay, 1));
      const uniforms = { uTime: { value: 0 }, uProgress: { value: 0 }, uPixel: { value: dpr * 4.5 } };
      const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const points = new THREE.Points(geo, mat);
      points.rotation.z = -0.12;
      scene.add(points);

      // Faint month rings: the year's calendar, centre to rim.
      const rings = new THREE.Group();
      const ringMat = new THREE.LineBasicMaterial({ color: 0x1d3a30, transparent: true, opacity: 0.55 });
      for (let m = 0; m <= 12; m++) {
        const r = 0.16 + 0.84 * (m / 12);
        const pts: InstanceType<typeof THREE.Vector3>[] = [];
        for (let k = 0; k <= 128; k++) {
          const a = (k / 128) * Math.PI * 2;
          pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
        }
        rings.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ringMat));
      }
      rings.rotation.z = -0.12;
      scene.add(rings);

      const resize = () => {
        const w = host.clientWidth;
        const h = host.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // Keep the whole disc in frame on tall phone screens.
        camera.position.set(0, 1.15, w < h ? 3.3 : 2.1);
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      const onMove = (e: PointerEvent) => {
        pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
        pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener("pointermove", onMove, { passive: true });

      let visible = true;
      let raf = 0;
      let last = 0;
      let start = 0;
      let angle = 0;
      const frameGap = lowEnd ? 1000 / 30 : 0;

      const draw = (now: number) => {
        raf = 0;
        if (!visible || disposed) return;
        if (now - last >= frameGap) {
          const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
          last = now;
          if (!start) start = now;
          uniforms.uTime.value = now / 1000;
          uniforms.uProgress.value = Math.min(1.2, (now - start) / 2600);
          angle += dt * 0.045;
          pointer.x += (pointer.tx - pointer.x) * 0.04;
          pointer.y += (pointer.ty - pointer.y) * 0.04;
          points.rotation.y = rings.rotation.y = angle + pointer.x * 0.25;
          points.rotation.x = rings.rotation.x = pointer.y * 0.12;
          renderer.render(scene, camera);
        }
        raf = requestAnimationFrame(draw);
      };
      const still = () => {
        uniforms.uProgress.value = 1.2;
        points.rotation.y = rings.rotation.y = 0.6;
        renderer.render(scene, camera);
      };
      const run = () => {
        if (reducedMotion()) {
          cancelAnimationFrame(raf);
          raf = 0;
          still();
        } else if (!raf && visible) {
          last = 0;
          raf = requestAnimationFrame(draw);
        }
      };
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) run();
      });
      io.observe(host);
      const offMotion = onMotionChange(run);
      run();

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        offMotion();
        window.removeEventListener("pointermove", onMove);
        geo.dispose();
        mat.dispose();
        ringMat.dispose();
        rings.children.forEach((c) => (c as InstanceType<typeof THREE.Line>).geometry.dispose());
        renderer.dispose();
        renderer.domElement.remove();
      };
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return <div ref={hostRef} className={`pointer-events-none ${className}`} />;
}
