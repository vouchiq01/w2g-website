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
        {offers.map((offer, i) => {
          const plan = plans.find((p) => p.kind === offer.kind);
          const hot = i === 0;
          return (
            <article key={offer.id} className={`lift group relative overflow-hidden rounded-[2rem] border ${hot ? 'deal-card border-orange-200 shadow-[0_24px_60px_-28px_rgba(234,88,12,0.55)]' : 'card'}`}>
              {offer.image_url && (
                <div className="relative aspect-[16/8] overflow-hidden">
                  <Photo src={offer.image_url} alt="" sizes="(max-width: 768px) 100vw, 50vw" className="transition duration-700 group-hover:scale-105" />
                  {offer.badge && <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-white shadow-lg shadow-red-600/30"><span className="pulse-dot" />{offer.badge}</span>}
                </div>
              )}
              <div className="p-7">
                {offer.badge && !offer.image_url && <span className="inline-flex items-center gap-2 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-white"><span className="pulse-dot" />{offer.badge}</span>}
                <h2 className="mt-4 text-2xl font-semibold">{offer.title}</h2>
                <p className={`mt-2 font-semibold ${hot ? 'text-orange-700' : ''}`}>{offer.subtitle}</p>
                <p className={`mt-2 ${hot ? 'text-slate-700' : 'text-muted'}`}>{offer.description}</p>
                {offer.code && (
                  <p className="mt-5 flex flex-wrap items-center gap-3 text-sm">
                    Use code
                    <code className="rounded-xl border-2 border-dashed border-orange-500 bg-yellow-100 px-4 py-1.5 font-mono text-base font-bold tracking-wider text-orange-700">{offer.code}</code>
                  </p>
                )}
                {offer.valid_to && <p className="mt-3 text-xs font-medium text-red-700">Ends {niceDate(offer.valid_to)}</p>}
                <Link href={`/book?${plan ? `plan=${plan.id}&` : ''}${offer.code ? `code=${offer.code}` : ''}`} className="btn-deal mt-6" data-track={`Offer: ${offer.title}`}>Use this offer</Link>
              </div>
            </article>
          );
        })}
      </section>
      <CtaBand />
    </>
  );
}
