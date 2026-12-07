import Link from 'next/link';
import { getSite } from '@/lib/api';
import { pageMeta, breadcrumbs } from '@/lib/seo';
import { niceDate } from '@/lib/format';
import { CtaBand, JsonLd, PageHero, Photo } from '@/components/ui';

export const generateMetadata = () =>
  pageMeta({ title: 'Coworking Offers in Bangalore: ₹99 Day Pass | Work2Gather', description: 'Current offers at Work2Gather coworking spaces, including the ₹99 day pass.', path: '/offers' });

export default async function Offers() {
  const { offers, plans } = await getSite();
  return (
    <>
      <JsonLd data={breadcrumbs([['Offers', '/offers']])} />
      <PageHero eyebrow="Offers" title="More work, less spend" lead="Current deals across our centres." />
      <section className="wrap section grid gap-6 md:grid-cols-2">
        {offers.length === 0 && <p className="lead md:col-span-2">There are no offers running right now. Check back soon.</p>}
        {offers.map((offer) => {
          const plan = plans.find((p) => p.kind === offer.kind);
          return (
            <article key={offer.id} className="card overflow-hidden">
              {offer.image_url && <div className="relative aspect-[16/8]"><Photo src={offer.image_url} alt="" sizes="(max-width: 768px) 100vw, 50vw" /></div>}
              <div className="p-7">
                {offer.badge && <span className="rounded-full bg-coral/10 px-3 py-1 text-xs font-bold text-coral">{offer.badge}</span>}
                <h2 className="mt-4 text-2xl font-semibold">{offer.title}</h2>
                <p className="mt-2 font-semibold">{offer.subtitle}</p>
                <p className="mt-2 text-muted">{offer.description}</p>
                {offer.code && <p className="mt-4 text-sm">Use code <code className="rounded-lg border border-dashed border-plum bg-plum/5 px-3 py-1 font-bold text-plum">{offer.code}</code></p>}
                {offer.valid_to && <p className="mt-3 text-xs text-muted">Valid till {niceDate(offer.valid_to)}</p>}
                <Link href={`/book?${plan ? `plan=${plan.id}&` : ''}${offer.code ? `code=${offer.code}` : ''}`} className="btn-primary mt-6" data-track={`Offer: ${offer.title}`}>Use this offer</Link>
              </div>
            </article>
          );
        })}
      </section>
      <CtaBand />
    </>
  );
}
