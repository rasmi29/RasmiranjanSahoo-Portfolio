import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Project } from "@/lib/projects";

/**
 * The link-preview image for a project page: public/og/<slug>.jpg, a 1200×630
 * JPEG built from the cover by `npm run og` (scripts/build-og-images.mjs).
 * Covers themselves are WebP or SVG, which LinkedIn and WhatsApp don't
 * reliably show in a preview.
 *
 * Falls back to the site card when a project has no JPEG yet. Server-only:
 * it checks the file at build time, so call it from generateMetadata or a
 * page's `metadata`, never from a client component.
 */
export function shareImage(p: Pick<Project, "slug" | "cover">) {
  const url = `/og/${p.slug}.jpg`;
  const exists = existsSync(join(process.cwd(), "public", "og", `${p.slug}.jpg`));
  return { url: exists ? url : "/og.jpg", width: 1200, height: 630, alt: p.cover.alt };
}
