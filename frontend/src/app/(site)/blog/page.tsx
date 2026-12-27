import Link from 'next/link';
import { getPosts } from '@/lib/api';
import { pageMeta, breadcrumbs } from '@/lib/seo';
import { niceDate } from '@/lib/format';
import { CtaBand, JsonLd, PageHero, Photo } from '@/components/ui';

export const generateMetadata = () =>
  pageMeta({ title: 'Coworking, Startup & Productivity Blog | Work2Gather', description: 'Practical articles on coworking, virtual offices, managed offices and working well in Bengaluru.', path: '/blog' });

export default async function Blog() {
  const posts = await getPosts();
  return (
    <>
      <JsonLd data={breadcrumbs([['Blog', '/blog']])} />
      <PageHero eyebrow="Blog" title="Ideas for better workdays" lead="Notes on coworking, building teams and working well in Bengaluru." />
      <section className="wrap section grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.length === 0 && <p className="lead">New articles are on the way.</p>}
        {posts.map((p) => (
          <Link key={p.slug} href={`/blog/${p.slug}`} className="card lift group overflow-hidden">
            <div className="relative aspect-[16/10] overflow-hidden"><Photo src={p.cover_url} alt="" sizes="(max-width: 640px) 100vw, 33vw" className="transition duration-500 group-hover:scale-105" /></div>
            <div className="p-5">
              <p className="text-xs text-muted">{niceDate(p.published_at)}{p.tags[0] ? ` · ${p.tags[0]}` : ''}</p>
              <h2 className="mt-2 text-xl font-extrabold leading-snug">{p.title}</h2>
              <p className="mt-2 text-sm text-muted">{p.excerpt}</p>
            </div>
          </Link>
        ))}
      </section>
      <CtaBand />
    </>
  );
}
