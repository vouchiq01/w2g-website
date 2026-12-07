import { getSite } from '@/lib/api';
import { pageMeta, breadcrumbs } from '@/lib/seo';
import { CtaBand, JsonLd, LocationCard, PageHero } from '@/components/ui';

export const generateMetadata = () =>
  pageMeta({ title: 'Coworking Centres in Kasturi Nagar & Rajaji Nagar | Work2Gather', description: 'Find your nearest Work2Gather coworking space in Bengaluru, with directions, photos and online booking.', path: '/locations' });

export default async function Locations() {
  const { locations, brands } = await getSite();
  return (
    <>
      <JsonLd data={breadcrumbs([['Centres', '/locations']])} />
      <PageHero eyebrow="Centres" title="Find your nearest Work2Gather" lead="Pick the address that makes your commute easiest." />
      <section className="wrap section grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {locations.map((l) => <LocationCard key={l.id} location={l} brand={brands.find((b) => b.id === l.brand_id)} />)}
      </section>
      <CtaBand />
    </>
  );
}
