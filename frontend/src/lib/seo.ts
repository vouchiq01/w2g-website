import type { Metadata } from 'next';
import { SITE_URL } from './config';

export function pageMeta({ title, description, path, image, type = 'website' }: { title: string; description: string; path: string; image?: string; type?: 'website' | 'article' }): Metadata {
  const images = image ? [image] : ['/opengraph-image'];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, type, siteName: 'Work2Gather', locale: 'en_IN', images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export const breadcrumbs = (items: [string, string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [['Home', '/'], ...items].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${path}` })),
});
