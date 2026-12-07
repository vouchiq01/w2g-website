import { getSite } from '@/lib/api';
import { pageMeta, breadcrumbs } from '@/lib/seo';
import { CtaBand, Heading, JsonLd, PageHero, PlanCard } from '@/components/ui';

export const generateMetadata = () =>
  pageMeta({ title: 'Coworking Prices in Bangalore: Day Pass, Desks & Cabins | Work2Gather', description: 'Transparent coworking rates: ₹99 day pass, hot desks, dedicated desks, private cabins, meeting rooms and virtual offices across W2G Gold and W2G Platinum.', path: '/pricing' });

export default async function Pricing() {
  const { plans, brands, site } = await getSite();
  const shared = plans.filter((p) => !p.brand_id);
  return (
    <>
      <JsonLd data={breadcrumbs([['Pricing', '/pricing']])} />
      <PageHero eyebrow="Pricing" title="Simple plans, no surprises" lead={site.footer_note} />
      <section className="wrap section">
        <Heading title="Available everywhere" />
        <div className="mt-8 grid gap-5 md:grid-cols-3">{shared.map((p) => <PlanCard key={p.id} plan={p} />)}</div>
        {brands.map((brand) => (
          <div key={brand.id} id={brand.slug} className="mt-20 scroll-mt-24">
            <Heading eyebrow={brand.tagline} title={brand.name} />
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {plans.filter((p) => p.brand_id === brand.id).map((p) => <PlanCard key={p.id} plan={p} brand={brand} />)}
            </div>
          </div>
        ))}
      </section>
      <CtaBand title="Need something for a bigger team?" lead="Tell us your headcount and we will put together a plan." />
    </>
  );
}
