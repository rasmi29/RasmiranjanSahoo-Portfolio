"use client";

import { useEffect } from "react";

/** Marks <html data-nav="client"> once the visitor moves within the site (see globals.css). */
export function markClientNav() {
  const root = document.documentElement;
  if (root.dataset.nav !== "client") root.dataset.nav = "client";
}

/**
 * Notes the first in-site navigation, before it renders, so the new page's
 * cover doesn't run its load-time rise on top of the morph that brings it in
 * (components/work/CoverTransition.tsx). Watches link clicks (capture phase,
 * ahead of Next's own handler) and Back/Forward; the Ctrl+K menu calls
 * markClientNav() itself.
 */
export default function PageTransitions() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download")) return;
      if (link.target && link.target !== "_self") return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      markClientNav();
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", markClientNav);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", markClientNav);
    };
  }, []);

  return null;
}
