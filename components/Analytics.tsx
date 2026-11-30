"use client";

import { useEffect } from "react";
import Script from "next/script";
import { UMAMI, track } from "@/lib/analytics";

/**
 * Loads Umami and forwards clicks on any element carrying
 * `data-track="event_name"` (plus optional `data-track-label`).
 *
 * Umami's own `data-umami-event` attribute is avoided on purpose: on a link it
 * cancels the click and reloads the page at the link's URL, which would break
 * client-side navigation and the résumé overlay. This listener only observes.
 */
export default function Analytics() {
  useEffect(() => {
    if (!UMAMI.websiteId) return;
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-track]");
      if (!el) return;
      track(el.dataset.track!, {
        label: el.dataset.trackLabel ?? el.getAttribute("href") ?? "",
        page: window.location.pathname,
      });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  if (!UMAMI.websiteId) return null;

  return (
    <Script
      src={UMAMI.src}
      data-website-id={UMAMI.websiteId}
      data-domains={UMAMI.domains}
      strategy="afterInteractive"
    />
  );
}
