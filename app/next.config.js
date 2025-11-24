/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable standalone output for Docker deployments
  // This creates a minimal, self-contained build in .next/standalone
  output: 'standalone',

  experimental: {
    // Disable server minification to preserve class names for MikroORM
    serverMinification: false,
  },

  // Empty turbopack config to silence the "no turbopack config" warning
  turbopack: {},

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'images.pexels.com',
      },
      // DigitalOcean Spaces CDN (update with your actual space name and region)
      {
        protocol: 'https',
        hostname: '*.digitaloceanspaces.com',
      },
      {
        protocol: 'https',
        hostname: '*.cdn.digitaloceanspaces.com',
      },
    ],
  },
};

export default nextConfig;
