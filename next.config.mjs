import postgres from 'postgres';

// Kept in sync with app/db/postgres.ts: local servers have no TLS.
const isLocal = /@(localhost|127\.0\.0\.1|\[::1\])[:\/]/.test(
  process.env.POSTGRES_URL ?? ''
);

export const sql = postgres(process.env.POSTGRES_URL, {
  ssl: isLocal ? false : 'allow',
});

const nextConfig = {
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
  transpilePackages: ['next-mdx-remote'],
  async redirects() {
    if (!process.env.POSTGRES_URL) {
      return [];
    }

    try {
      let redirects = await sql`
        SELECT source, destination, permanent
        FROM redirects;
      `;

      return redirects.map(({ source, destination, permanent }) => ({
        source,
        destination,
        permanent: !!permanent,
      }));
    } catch (error) {
      // A fresh database without db/schema.sql applied shouldn't fail the build.
      console.warn('Skipping DB redirects:', error.message);
      return [];
    }
  },
  // headers() {
  //   return [
  //     {
  //       source: '/(.*)',
  //       headers: securityHeaders,
  //     },
  //   ];
  // },
  images: {
    domains: ['d12g7i3vymjmyt.cloudfront.net'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*',
      },
      {
        protocol: 'https',
        hostname: 'd12g7i3vymjmyt.cloudfront.net',
      },
    ],
  },
};

const ContentSecurityPolicy = `
    script-src 'self' 'unsafe-eval' 'unsafe-inline' cdn.vercel-insights.com vercel.live va.vercel-scripts.com;
    style-src 'self' 'unsafe-inline';
    connect-src *;
    font-src 'self' data:;
`;

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: ContentSecurityPolicy.replace(/\n/g, ''),
  },
  {
    key: 'Referrer-Policy',
    value: 'origin-when-cross-origin',
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'on',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains; preload',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
];

export default nextConfig;
