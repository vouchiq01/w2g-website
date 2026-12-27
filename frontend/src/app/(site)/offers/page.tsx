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
      <section className={`wrap section grid gap-6 ${offers.length > 1 ? 'md:grid-cols-2' : ''}`}>
        {offers.length === 0 && <p className="lead md:col-span-2">There are no offers running right now. Check back soon.</p>}
        {offers.map((offer, i) => {
          const plan = plans.find((p) => p.kind === offer.kind);
          const hot = i === 0;
          const wide = offers.length === 1 && !!offer.image_url;
          return (
            <article key={offer.id} className={`lift group relative overflow-hidden rounded-lg ${hot ? 'bg-navy text-white' : 'bg-panel'} ${wide ? 'md:grid md:grid-cols-2' : ''}`}>
              {offer.image_url && (
                <div className={`relative aspect-[16/8] overflow-hidden ${wide ? 'md:aspect-auto md:min-h-96' : ''}`}>
                  <Photo src={offer.image_url} alt="" sizes="(max-width: 768px) 100vw, 50vw" className="transition duration-700 group-hover:scale-105" />
                  {offer.badge && <span className="absolute left-4 top-4 deal-chip inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wide"><span className="pulse-dot" />{offer.badge}</span>}
                </div>
              )}
              <div className={`p-7 ${wide ? 'md:flex md:flex-col md:items-start md:justify-center md:p-12' : ''}`}>
                {offer.badge && !offer.image_url && <span className="deal-chip inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wide"><span className="pulse-dot" />{offer.badge}</span>}
                <h2 className="mt-4 text-3xl font-extrabold leading-tight">{offer.title}</h2>
                <p className={`mt-2 font-bold ${hot ? 'text-lite' : ''}`}>{offer.subtitle}</p>
                <p className={`mt-2 ${hot ? 'text-white/85' : 'text-muted'}`}>{offer.description}</p>
                {offer.code && (
                  <p className="mt-5 flex flex-wrap items-center gap-3 text-sm">
                    Use code
                    <code className="rounded-lg border-2 border-dashed border-deal bg-white px-4 py-1.5 font-mono text-base font-bold tracking-wider text-ink">{offer.code}</code>
                  </p>
                )}
                {offer.valid_to && <p className={`mt-3 text-xs font-bold ${hot ? 'text-deal' : 'text-red-700'}`}>Ends {niceDate(offer.valid_to)}</p>}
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
