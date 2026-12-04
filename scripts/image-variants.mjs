// Writes the resized images that lib/imageLoader.ts points next/image at:
// every raster image under public/, as WebP at each width the site's srcsets
// can ask for (next.config.js deviceSizes + imageSizes), into
// out/_img/<width>/<path>.webp. Never enlarges: a width past the original
// gets the original size.
//
// Results are cached in node_modules/.cache/image-variants (keyed by file
// size and modification time), since `next build` empties out/ each time.
//
// usage: node scripts/image-variants.mjs   (runs after `next build`)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import sharp from "sharp";

const require = createRequire(import.meta.url);
const { images } = require("../next.config.js");
const WIDTHS = [...new Set([...images.imageSizes, ...images.deviceSizes])].sort((a, b) => a - b);
const PUBLIC = "public";
const OUT = path.join("out", "_img");
const CACHE = path.join("node_modules", ".cache", "image-variants");
const RASTER = /\.(png|jpe?g|webp|avif)$/i;

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : RASTER.test(e.name) ? [p] : [];
  });

if (!fs.existsSync("out")) {
  console.error("image-variants: out/ is missing; run next build first");
  process.exit(1);
}

const sources = walk(PUBLIC);
const seen = new Map();
for (const src of sources) {
  const key = path.relative(PUBLIC, src).replace(RASTER, ".webp").toLowerCase();
  if (seen.has(key)) throw new Error(`image-variants: ${src} and ${seen.get(key)} would both become ${key}`);
  seen.set(key, src);
}

let made = 0;
let cached = 0;
const jobs = sources.flatMap((src) => WIDTHS.map((width) => ({ src, width })));
const run = async ({ src, width }) => {
  const rel = path.relative(PUBLIC, src).replace(RASTER, ".webp");
  const stat = fs.statSync(src);
  const stamp = `${stat.size}-${Math.round(stat.mtimeMs)}`;
  const cacheFile = path.join(CACHE, String(width), `${rel}.${stamp}`);
  const outFile = path.join(OUT, String(width), rel);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  if (fs.existsSync(cacheFile)) {
    fs.copyFileSync(cacheFile, outFile);
    cached++;
    return;
  }
  const buffer = await sharp(src).resize({ width, withoutEnlargement: true }).webp({ quality: 74, effort: 4 }).toBuffer();
  fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
  fs.writeFileSync(cacheFile, buffer);
  fs.writeFileSync(outFile, buffer);
  made++;
};

// A few at a time: sharp uses its own threads per image.
const queue = [...jobs];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) await run(queue.shift());
  }),
);
console.log(`image-variants: ${sources.length} images × ${WIDTHS.length} widths (${WIDTHS.join(", ")}): ${made} made, ${cached} from cache`);
