import { Suspense } from 'react';
import { ManageBooking } from '@/components/ManageBooking';

export const metadata = { title: 'Manage booking | Work2Gather', robots: { index: false } };

export default function ManageBookingPage() {
  return (
    <section className="wrap section">
      <h1 className="mb-8 text-center text-4xl font-semibold sm:text-6xl">Manage your booking</h1>
      <Suspense><ManageBooking /></Suspense>
    </section>
  );
}
