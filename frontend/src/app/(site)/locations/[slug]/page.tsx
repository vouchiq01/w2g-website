import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MapPin, Phone, Clock } from 'lucide-react';
import { getSite } from '@/lib/api';
import { pageMeta, breadcrumbs } from '@/lib/seo';
import { SITE_URL } from '@/lib/config';
import { mapEmbed, mapLink, telHref } from '@/lib/format';
import { CtaBand, Heading, Icon, JsonLd, PageHero, Photo, PlanCard } from '@/components/ui';

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getSite()).locations.map((l) => ({ slug: l.slug }));
}

async function find({ params }: Props) {
  const { slug } = await params;
  const data = await getSite();
  const location = data.locations.find((l) => l.slug === slug);
  if (!location) notFound();
  return { location, ...data };
}

export async function generateMetadata(props: Props) {
  const { location } = await find(props);
  return pageMeta({
    title: location.seo_title || `Coworking Space in ${location.area}, Bangalore | Work2Gather`,
    description: (location.seo_description || location.description).slice(0, 160),
    path: `/locations/${location.slug}`,
    image: location.image_url,
  });
}

export default async function LocationPage(props: Props) {
  const { location, site, brands, plans, amenities, gallery } = await find(props);
  const brand = brands.find((b) => b.id === location.brand_id);
  const phone = location.phone || site.phone;
  const offered = plans.filter((p) => !p.brand_id || p.brand_id === location.brand_id);
  const photos = gallery.filter((g) => g.location_id === location.id);

  return (
    <>
      <JsonLd data={breadcrumbs([['Centres', '/locations'], [location.name, `/locations/${location.slug}`]])} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'CoworkingSpace', name: `${site.name} ${location.name}`, url: `${SITE_URL}/locations/${location.slug}`,
        image: location.image_url || undefined, telephone: phone, description: location.description, hasMap: mapLink(location.map_query || location.address),
        address: { '@type': 'PostalAddress', streetAddress: location.address, addressLocality: location.city, addressRegion: 'Karnataka', postalCode: location.pincode, addressCountry: 'IN' },
      }} />
      <PageHero eyebrow={`${brand?.name ?? 'Work2Gather'} · ${location.area}`} title={`Coworking at ${location.name}`} lead={location.description} image={location.image_url}>
        <Link href={`/book?location=${location.id}`} className="btn-primary">Book this centre</Link>
        <a href={mapLink(location.map_query || location.address)} target="_blank" rel="noopener noreferrer" className="btn-ghost">Get directions</a>
      </PageHero>

      <section className="wrap section grid gap-8 lg:grid-cols-2">
        <div className="card p-7">
          <h2 className="text-2xl font-extrabold">Visit us</h2>
          <p className="mt-5 flex gap-3"><MapPin className="mt-1 size-5 shrink-0 text-accent-dark" aria-hidden /><span>{location.address} {location.pincode}</span></p>
          <p className="mt-3 flex gap-3"><Phone className="mt-1 size-5 shrink-0 text-accent-dark" aria-hidden /><a href={telHref(phone)} className="font-medium">{phone}</a></p>
          <p className="mt-3 flex gap-3"><Clock className="mt-1 size-5 shrink-0 text-accent-dark" aria-hidden />{site.hours_label}</p>
          <ul className="mt-7 grid grid-cols-2 gap-3 border-t border-ink/10 pt-6 text-sm">
            {amenities.map((a) => <li key={a.id} className="flex items-center gap-2"><Icon name={a.icon} className="size-4 text-accent-dark" />{a.name}</li>)}
          </ul>
        </div>
        <iframe title={`Map of ${location.name}`} src={mapEmbed(location.map_query || location.address)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="min-h-96 w-full rounded-lg border-0" />
      </section>

      {photos.length > 0 && (
        <section className="wrap grid grid-cols-2 gap-3 pb-16 md:grid-cols-4">
          {photos.map((g) => <div key={g.id} className="relative aspect-square overflow-hidden rounded-lg"><Photo src={g.image_url} alt={g.caption} sizes="25vw" /></div>)}
        </section>
      )}

      <section className="wrap pb-20">
        <Heading title="Plans at this centre" />
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {offered.map((p) => <PlanCard key={p.id} plan={p} brand={p.brand_id ? brand : undefined} locationId={location.id} />)}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
