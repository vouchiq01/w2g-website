import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Check } from 'lucide-react';
import { getSite } from '@/lib/api';
import { pageMeta, breadcrumbs } from '@/lib/seo';
import { CtaBand, Heading, JsonLd, LocationCard, PageHero, PlanCard } from '@/components/ui';

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getSite()).brands.map((b) => ({ slug: b.slug }));
}

async function find({ params }: Props) {
  const { slug } = await params;
  const data = await getSite();
  const brand = data.brands.find((b) => b.slug === slug);
  if (!brand) notFound();
  return { brand, ...data };
}

export async function generateMetadata(props: Props) {
  const { brand } = await find(props);
  return pageMeta({ title: `${brand.name} Coworking in Bangalore | Work2Gather`, description: brand.description.slice(0, 160), path: `/brands/${brand.slug}`, image: brand.image_url });
}

export default async function BrandPage(props: Props) {
  const { brand, plans, locations } = await find(props);
  const centres = locations.filter((l) => l.brand_id === brand.id);
  return (
    <>
      <JsonLd data={breadcrumbs([[brand.name, `/brands/${brand.slug}`]])} />
      <PageHero eyebrow={brand.name} title={brand.tagline} lead={brand.description} image={brand.image_url}>
        <Link href={`/book${centres[0] ? `?location=${centres[0].id}` : ''}`} className="btn-primary">Book {brand.name}</Link>
      </PageHero>
      <section className="wrap section">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {brand.features.map((f) => <li key={f} className="card flex gap-3 rounded-xl p-5 text-sm font-medium"><Check className="size-5 shrink-0 text-accent-dark" aria-hidden />{f}</li>)}
        </ul>
        <div className="mt-20">
          <Heading title={`${brand.name} plans`} />
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {plans.filter((p) => p.brand_id === brand.id || p.kind === 'day_pass').map((p) => (
              <PlanCard key={p.id} plan={p} brand={p.brand_id ? brand : undefined} locationId={centres[0]?.id} />
            ))}
          </div>
        </div>
        {centres.length > 0 && (
          <div className="mt-20">
            <Heading title="Where to find it" />
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{centres.map((l) => <LocationCard key={l.id} location={l} brand={brand} />)}</div>
          </div>
        )}
      </section>
      <CtaBand />
    </>
  );
}
