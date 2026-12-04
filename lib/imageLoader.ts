/**
 * next/image loader for the static export.
 *
 * With `images.unoptimized` every device downloaded and decoded each
 * picture at full size: the hero reel's 205px thumbnails pulled 1600px
 * covers. Now next/image builds a real srcset, and each width points at a
 * resized WebP that scripts/image-variants.mjs writes to out/_img/<width>/
 * after `next build`. The widths are next.config.js's deviceSizes and
 * imageSizes.
 *
 * In development, and for SVGs and remote images, the original is used.
 */
export default function imageLoader({ src, width }: { src: string; width: number }) {
  if (process.env.NODE_ENV !== "production" || !src.startsWith("/") || !/\.(png|jpe?g|webp|avif)$/i.test(src)) return src;
  return `/_img/${width}${encodeURI(src.replace(/\.(png|jpe?g|webp|avif)$/i, ".webp"))}`;
}
