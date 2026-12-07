import type { MetadataRoute } from 'next';
import { getSite, getPosts } from '@/lib/api';
import { SITE_URL } from '@/lib/config';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [site, posts] = await Promise.all([getSite(), getPosts()]);
  const url = (path: string, priority: number, lastModified?: string) => ({ url: `${SITE_URL}${path}`, priority, lastModified });
  return [
    url('/', 1),
    ...['/book', '/pricing', '/locations', '/offers'].map((p) => url(p, 0.9)),
    ...['/about', '/gallery', '/contact', '/blog'].map((p) => url(p, 0.7)),
    ...site.pages.map((p) => url(p.type === 'solution' ? `/solutions/${p.slug}` : `/${p.slug}`, p.type === 'solution' ? 0.8 : 0.2)),
    ...site.brands.map((b) => url(`/brands/${b.slug}`, 0.8)),
    ...site.locations.map((l) => url(`/locations/${l.slug}`, 0.9)),
    ...posts.map((p) => url(`/blog/${p.slug}`, 0.6, p.updated_at)),
  ];
}
