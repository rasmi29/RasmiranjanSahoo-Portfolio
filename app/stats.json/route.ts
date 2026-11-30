import { STATS } from "@/lib/site";

export const dynamic = "force-static";

/**
 * Headline totals as JSON, written to out/stats.json at build time.
 *
 * The Rathaworks site (work.rasmiranjan.in) reads this when it builds, so the
 * numbers are counted once, here, from lib/workInventory.ts. Keep the keys
 * stable: renaming one makes that site fall back to its last committed copy.
 */
export function GET() {
  return Response.json({
    websites: STATS.websites,
    apps: STATS.apps,
    appsInDevelopment: STATS.appsInDevelopment,
  });
}
