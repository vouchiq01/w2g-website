import Link from 'next/link';
import { getPost, getPosts } from '@/lib/api';
import { pageMeta, breadcrumbs } from '@/lib/seo';
import { SITE_URL } from '@/lib/config';
import { niceDate } from '@/lib/format';
import { CtaBand, JsonLd, Photo } from '@/components/ui';
import { Markdown } from '@/components/Markdown';

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getPosts()).slice(0, 100).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props) {
  const post = await getPost((await params).slug);
  return pageMeta({ title: post.seo_title || `${post.title} | Work2Gather`, description: post.seo_description || post.excerpt, path: `/blog/${post.slug}`, image: post.cover_url, type: 'article' });
}

export default async function PostPage({ params }: Props) {
  const post = await getPost((await params).slug);
  const more = (await getPosts()).filter((p) => p.slug !== post.slug).slice(0, 3);
  return (
    <>
      <JsonLd data={breadcrumbs([['Blog', '/blog'], [post.title, `/blog/${post.slug}`]])} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.excerpt, image: post.cover_url || undefined,
        datePublished: post.published_at, dateModified: post.updated_at, mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
        author: { '@type': 'Organization', name: 'Work2Gather' }, publisher: { '@type': 'Organization', name: 'Work2Gather' },
      }} />
      <article className="wrap !max-w-3xl py-12 sm:py-16">
        <Link href="/blog" className="text-sm font-medium text-accent-dark">← All articles</Link>
        <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-6xl">{post.title}</h1>
        <p className="mt-4 text-sm text-muted">{niceDate(post.published_at)} · Work2Gather</p>
        {post.cover_url && <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-lg"><Photo src={post.cover_url} alt="" priority sizes="(max-width: 800px) 100vw, 768px" /></div>}
        <div className="mt-8"><Markdown text={post.content} /></div>
      </article>
      {more.length > 0 && (
        <section className="wrap !max-w-3xl pb-16">
          <h2 className="text-2xl font-extrabold">Read next</h2>
          <ul className="mt-4 divide-y divide-ink/10">{more.map((p) => <li key={p.slug}><Link href={`/blog/${p.slug}`} className="block py-4 font-medium hover:text-accent-dark">{p.title}</Link></li>)}</ul>
        </section>
      )}
      <CtaBand />
    </>
  );
}
