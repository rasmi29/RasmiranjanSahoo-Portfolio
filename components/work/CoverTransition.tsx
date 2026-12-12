import { ViewTransition, type ReactElement } from "react";

/**
 * A project's cover, named so that it morphs between pages: click a project
 * card and its picture grows into the cover at the top of the project's page
 * (and shrinks back on the way out), instead of the page simply cutting over.
 *
 * React's <ViewTransition> drives the browser's View Transitions API during
 * Next.js navigations. Each name may be on the page only once, so wrap one
 * cover per project per page: the hero's project reel repeats its covers and
 * stays out of this. `default="none"` keeps the cover still in any other
 * transition. Browsers without the API just navigate as before. The timing
 * and the reduced-motion rules are in globals.css (".morph").
 */
export default function CoverTransition({ slug, children }: { slug: string; children: ReactElement }) {
  return (
    <ViewTransition name={`project-cover-${slug}`} share="morph" default="none">
      {children}
    </ViewTransition>
  );
}
