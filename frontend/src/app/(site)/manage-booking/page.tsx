import { Split } from '@/components/ui';
import { Suspense } from 'react';
import { ManageBooking } from '@/components/ManageBooking';

export const metadata = { title: 'Manage booking | Work2Gather', robots: { index: false } };

export default function ManageBookingPage() {
  return (
    <section className="wrap section">
      <p className="eyebrow text-center">Your booking</p>
      <h1 className="mb-10 mt-3 text-center text-4xl sm:text-6xl"><Split text="Manage your booking" /></h1>
      <Suspense><ManageBooking /></Suspense>
    </section>
  );
}
