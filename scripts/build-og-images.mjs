/**
 * Builds the link-preview image for every project:
 *
 *   public/og/<slug>.jpg   1200×630 JPEG, cropped from the project's cover
 *
 *   npm run og
 *
 * Project pages share their cover as the preview image, but covers are WebP
 * or SVG, which LinkedIn, WhatsApp and other apps don't reliably render in a
 * link preview. JPEG at 1200×630 is the format and size they all accept.
 *
 * Run it after adding a project or changing a cover, and commit the output.
 * A project without a JPEG falls back to the site card (lib/shareImage.ts).
 * Needs Node 22.18+ (it imports lib/projects.ts directly) and sharp, which
 * Next.js already installs.
 */
import { mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { projects } from "../lib/projects.ts";

const root = join(import.meta.dirname, "..");
const outDir = join(root, "public", "og");
mkdirSync(outDir, { recursive: true });

const WIDTH = 1200;
const HEIGHT = 630;

for (const p of projects) {
  const source = join(root, "public", decodeURI(p.cover.src));
  const target = join(outDir, `${p.slug}.jpg`);
  // SVG covers are rendered at a higher density so text stays sharp.
  const input = p.cover.src.endsWith(".svg") ? sharp(source, { density: 192 }) : sharp(source);
  await input
    .resize(WIDTH, HEIGHT, { fit: "cover", position: "centre" })
    .flatten({ background: "#000000" })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(target);
  console.log(`og/${p.slug}.jpg  ${Math.round(statSync(target).size / 1024)} KB`);
}
