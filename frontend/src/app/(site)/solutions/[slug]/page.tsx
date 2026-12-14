import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSite } from '@/lib/api';
import { pageMeta, breadcrumbs } from '@/lib/seo';
import { CtaBand, Heading, JsonLd, PageHero, PlanCard } from '@/components/ui';
import { Markdown } from '@/components/Markdown';

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getSite()).pages.filter((p) => p.type === 'solution').map((p) => ({ slug: p.slug }));
}

async function find({ params }: Props) {
  const { slug } = await params;
  const data = await getSite();
  const page = data.pages.find((p) => p.slug === slug && p.type === 'solution');
  if (!page) notFound();
  return { page, ...data };
}

export async function generateMetadata(props: Props) {
  const { page } = await find(props);
  return pageMeta({ title: page.seo_title || `${page.title} | Work2Gather`, description: page.seo_description || page.summary, path: `/solutions/${page.slug}`, image: page.image_url });
}

export default async function Solution(props: Props) {
  const { page, plans, brands, locations } = await find(props);
  const offered = plans.filter((p) => page.plan_kinds.includes(p.kind));
  const quoteOnly = offered.length > 0 && offered.every((p) => p.billing_unit === 'quote');
  const cta = quoteOnly ? `/contact?interest=${encodeURIComponent(page.title)}` : `/book${offered[0] ? `?plan=${offered[0].id}` : ''}`;
  return (
    <>
      <JsonLd data={breadcrumbs([[page.title, `/solutions/${page.slug}`]])} />
      <PageHero eyebrow={page.title} title={page.headline || page.title} lead={page.summary} image={page.image_url}>
        <Link href={cta} className="btn-primary">{quoteOnly ? 'Get a quote' : 'Book now'}</Link>
        <Link href="/contact" className="btn-ghost">Talk to us</Link>
      </PageHero>
      <section className="wrap section grid gap-12 lg:grid-cols-[1fr_320px]">
        <Markdown text={page.body} />
        <aside className="card h-fit p-6">
          <p className="font-display text-xl font-semibold">Available at</p>
          <ul className="mt-4 space-y-3 text-sm">
            {locations.map((l) => <li key={l.id}><Link href={`/locations/${l.slug}`} className="font-medium hover:text-accent-dark">{l.name}</Link><span className="block text-muted">{l.area}</span></li>)}
          </ul>
        </aside>
      </section>
      {offered.length > 0 && (
        <section className="wrap pb-20">
          <Heading title="Rates" />
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {offered.map((p) => <PlanCard key={p.id} plan={p} brand={brands.find((b) => b.id === p.brand_id)} />)}
          </div>
        </section>
      )}
      <CtaBand />
    </>
  );
}
