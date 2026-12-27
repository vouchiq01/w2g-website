export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '');

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')
)
  // w2g-website.vercel.app is another company's site, not this project.
  .replace('//w2g-website.vercel.app', '//w2g-website-delta.vercel.app')
  .replace(/\/$/, '');
