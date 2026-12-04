/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  images: {
    // Resized copies are written after the build by scripts/image-variants.mjs
    // and served through lib/imageLoader.ts, so phones and the 205px reel
    // thumbnails no longer decode full-size pictures.
    loader: 'custom',
    loaderFile: './lib/imageLoader.ts',
    deviceSizes: [480, 828, 1200, 1920],
    imageSizes: [128, 256],
  },
};

module.exports = nextConfig;
