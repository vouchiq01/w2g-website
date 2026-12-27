import { Suspense } from 'react';
import { getSite } from '@/lib/api';
import { pageMeta, breadcrumbs } from '@/lib/seo';
import { JsonLd, Split } from '@/components/ui';
import { BookingForm } from '@/components/BookingForm';

export const generateMetadata = () =>
  pageMeta({ title: 'Book a Coworking Seat Online in Bangalore | Work2Gather', description: 'Book a ₹99 day pass, desk, cabin or meeting room online with live availability.', path: '/book' });

export default async function Book() {
  const { site, brands, locations, plans, booking } = await getSite();
  return (
    <section className="wrap py-10 sm:py-14">
      <JsonLd data={breadcrumbs([['Book', '/book']])} />
      <p className="eyebrow">Reserve</p>
      <h1 className="mt-3 text-4xl sm:text-6xl"><Split text="Book your space" /></h1>
      <p className="lead mb-10">Live availability, instant reference, pay at the centre.</p>
      <Suspense fallback={<div className="card min-h-[30rem]" />}>
        <BookingForm brands={brands} locations={locations} plans={plans} booking={booking} whatsapp={site.whatsapp} />
      </Suspense>
    </section>
  );
}
