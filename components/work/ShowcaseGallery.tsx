"use client";

import { useRef, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import SwipeDots, { useSnapIndex } from "@/components/ui/SwipeDots";
import { hostOf, showcase } from "@/lib/showcase";

/**
 * The UI showcase: live sites in browser frames. The screenshot and the
 * "Visit" link open the real site; sites that are also projects get a
 * second link to their page here. Phones swipe through a row; from md up,
 * a grid. Hover moves only transform and opacity.
 */
export default function ShowcaseGallery() {
  const rowRef = useRef<HTMLUListElement>(null);
  const active = useSnapIndex(rowRef, showcase.length);

  return (
    <>
      <ul
        ref={rowRef}
        className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden"
      >
        {showcase.map((site) => {
          const host = hostOf(site.url);
          return (
            <li
              key={site.id}
              style={{ "--site": site.accent } as CSSProperties}
              className="group/site relative w-[85%] shrink-0 snap-start md:w-auto"
            >
              {/* The site's colour as a soft light behind the tile on hover. */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 blur-xl transition-opacity duration-500 group-hover/site:opacity-40"
                style={{ background: "radial-gradient(60% 60% at 50% 30%, var(--site), transparent 70%)" }}
              />
              <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-neutral-950 transition-transform duration-500 ease-out group-hover/site:-translate-y-1">
                <a
                  href={site.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${site.name}, open ${host}`}
                  className="block focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-400"
                >
                  {/* Browser frame */}
                  <div className="flex items-center gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-2.5">
                    <span aria-hidden="true" className="flex gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-white/15" />
                      <span className="h-2 w-2 rounded-full bg-white/15" />
                      <span className="h-2 w-2 rounded-full bg-white/15" />
                    </span>
                    <span className="flex-1 truncate rounded-md bg-white/[0.04] px-3 py-1 text-center font-mono text-[11px] text-neutral-400">
                      {host}
                    </span>
                  </div>
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <Image
                      src={site.image.src}
                      alt={site.image.alt}
                      fill
                      sizes="(max-width: 768px) 85vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover object-top transition-transform duration-[1200ms] ease-out group-hover/site:scale-[1.04]"
                    />
                  </div>
                </a>
                <div className="flex flex-1 flex-col gap-3 p-6">
                  <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-neutral-500">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: "var(--site)" }} />
                    {site.label}
                  </p>
                  <h4 className="text-2xl font-bold tracking-tighter text-white">{site.name}</h4>
                  <p className="text-sm font-light leading-relaxed text-neutral-300">{site.what}</p>
                  <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-sm">
                    <a
                      href={site.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-white underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white"
                    >
                      Visit site
                      <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={1.5}>
                        <path d="M3.5 8.5l5-5M4.5 3.5h4v4" />
                      </svg>
                    </a>
                    {site.projectSlug && (
                      <Link
                        href={`/works/${site.projectSlug}`}
                        className="text-neutral-400 transition-colors hover:text-white"
                      >
                        About the build →
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
      <SwipeDots count={showcase.length} active={active} />
    </>
  );
}
