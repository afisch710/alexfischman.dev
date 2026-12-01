const fs = require('fs');
const path = require('path');
const skyLive = require('./sky-live.json');

// The live sky's runtime directory when scripts/fetch-sky-live.mjs has fetched the pinned version, else "" (the poster).
const skyLiveDir = `/sky-live/${skyLive.version}/`;
const hasSkyLive = fs.existsSync(path.join(__dirname, 'public', skyLiveDir, 'index.mjs'));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_SKY_LIVE: hasSkyLive ? skyLiveDir : '',
  },
  // Configure static export
  output: 'export',
  // Ensure images are optimized
  images: {
    unoptimized: true,
  },
  // Add trailing slashes to URLs for better SEO
  trailingSlash: true,
  // Remove webpack-specific configuration
  // webpack: (config, { isServer }) => {
  //   // Add custom webpack configuration if needed
  //   return config;
  // },
  // Ensure TypeScript path aliases work correctly
  experimental: {
    // Remove esmExternals which is webpack-specific
    // esmExternals: true,
    // Back restores the page's scroll position when the page renders, not on the page being left (a page transition
    // captures that page as it was)
    scrollRestoration: true,
  },
};

module.exports = nextConfig; 