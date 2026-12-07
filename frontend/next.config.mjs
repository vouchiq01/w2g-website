const api = process.env.NEXT_PUBLIC_API_URL ? new URL(process.env.NEXT_PUBLIC_API_URL) : null;

// Addresses from the previous WordPress website, so search rankings carry over.
const oldUrls = {
  '/about-us': '/about',
  '/co-working': '/solutions/coworking',
  '/managed-office': '/solutions/managed-office',
  '/virtual-office': '/solutions/virtual-office',
  '/ambika-corner': '/locations/kasturi-nagar-ambika-corner',
  '/icici-bank-building': '/locations/kasturi-nagar-rs-complex',
  '/kasturi-nagar-new-branch': '/locations/kasturi-nagar-ms-plaza',
  '/rajaji-nagar': '/locations/rajaji-nagar',
  '/blogs': '/blog',
};

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'work2gather.in', pathname: '/wp-content/uploads/**' },
      { protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' },
      ...(api ? [{ protocol: api.protocol.replace(':', ''), hostname: api.hostname, port: api.port, pathname: '/uploads/**' }] : []),
    ],
  },
  async redirects() {
    return Object.entries(oldUrls).map(([source, destination]) => ({ source, destination, permanent: true }));
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    }];
  },
};

export default nextConfig;
