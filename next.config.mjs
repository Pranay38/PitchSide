/** @type {import('next').NextConfig} */
const nextConfig = {

  experimental: {
    optimizePackageImports: ["@phosphor-icons/react"],
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },

  webpack: (config, { isServer, nextRuntime }) => {
    if (nextRuntime === 'edge') {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        crypto: false,
      };
    }
    return config;
  },

  // Image optimization - allow external image domains
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: '**' },
    ],
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    unoptimized: false,
  },

  // Pages retired because they showed placeholder or simulated data.
  async redirects() {
    return [
      { source: '/daily-fix', destination: '/', permanent: true },
      { source: '/managers/:slug*', destination: '/premier-league', permanent: true },
      { source: '/matchups/:slug*', destination: '/premier-league', permanent: true },
      { source: '/players/:slug*', destination: '/premier-league', permanent: true },
      { source: '/players', destination: '/premier-league', permanent: true },
      { source: '/vs', destination: '/', permanent: true },
      { source: '/vs/:slug*', destination: '/', permanent: true },
    ];
  },

  // Security headers (migrated from vercel.json)
  async headers() {
    const csp = "default-src 'self'; script-src 'self' 'unsafe-inline' " + (process.env.NODE_ENV === "development" ? "'unsafe-eval' " : "") + "https://www.googletagmanager.com https://www.google-analytics.com https://platform.twitter.com https://www.instagram.com https://connect.facebook.net https://www.tiktok.com https://challenges.cloudflare.com https://*.clerk.accounts.dev https://clerk.thetouchlinedribble.in https://*.clerk.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://*.clerk.accounts.dev https://*.clerk.com; font-src 'self' https://fonts.gstatic.com https://*.clerk.com; img-src 'self' data: blob: https: http:; connect-src 'self' https: wss:; frame-src 'self' https://www.youtube.com https://platform.twitter.com https://www.instagram.com https://www.tiktok.com https://www.sofascore.com https://widget.sofascore.com https://challenges.cloudflare.com https://*.clerk.accounts.dev https://*.clerk.com; worker-src 'self' blob:; media-src 'self' https:; object-src 'none'; base-uri 'self'";
    const securityHeaders = (frameOptions, frameAncestors) => [
      { key: 'X-Frame-Options', value: frameOptions },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-XSS-Protection', value: '1; mode=block' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Content-Security-Policy', value: `${csp}; frame-ancestors ${frameAncestors}` },
    ];
    return [
      // Nothing may frame the site...
      { source: '/((?!tactics/embed/).*)', headers: securityHeaders('DENY', "'none'") },
      // ...except tactics boards, which posts embed from the same site.
      { source: '/tactics/embed/:id*', headers: securityHeaders('SAMEORIGIN', "'self'") },
    ];
  },

};

export default nextConfig;
