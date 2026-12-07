import { notFound } from 'next/navigation';
import { getSite } from '@/lib/api';
import { pageMeta } from '@/lib/seo';
import { PageHero } from '@/components/ui';
import { Markdown } from '@/components/Markdown';

type Props = { params: Promise<{ legal: string }> };

export async function generateStaticParams() {
  return (await getSite()).pages.filter((p) => p.type === 'legal').map((p) => ({ legal: p.slug }));
}

async function find({ params }: Props) {
  const { legal } = await params;
  const page = (await getSite()).pages.find((p) => p.slug === legal && p.type === 'legal');
  if (!page) notFound();
  return page;
}

export async function generateMetadata(props: Props) {
  const page = await find(props);
  return pageMeta({ title: page.seo_title || page.title, description: page.seo_description || page.summary, path: `/${page.slug}` });
}

export default async function LegalPage(props: Props) {
  const page = await find(props);
  return (
    <>
      <PageHero title={page.headline || page.title} lead={page.summary} />
      <section className="wrap section !max-w-3xl"><Markdown text={page.body} /></section>
    </>
  );
}
