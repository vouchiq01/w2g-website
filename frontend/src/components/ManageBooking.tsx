'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/client';
import { niceDate, rupees } from '@/lib/format';

export function ManageBooking() {
  const params = useSearchParams();
  const [reference, setReference] = useState('');
  const [phone, setPhone] = useState('');
  const [booking, setBooking] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const fromLink = params.get('reference');
  useEffect(() => { if (fromLink) setReference(fromLink); }, [fromLink]);

  async function run(path: string) {
    setBusy(true);
    setError('');
    try {
      setBooking(await api(path, { reference, phone }));
      setConfirming(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <form className="card grid gap-4 p-6" onSubmit={(e) => { e.preventDefault(); setBooking(null); run('/api/bookings/lookup'); }}>
        <label><span className="label">Booking reference</span><input className="field uppercase" required value={reference} onChange={(e) => setReference(e.target.value)} placeholder="W2G-XXXXXX" /></label>
        <label><span className="label">Phone used for booking</span><input className="field" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        <button className="btn-dark" disabled={busy}>{busy ? 'Please wait…' : 'Find booking'}</button>
        {error && <p role="alert" className="text-sm font-medium text-rose-600">{error}</p>}
      </form>
      {booking && (
        <div className="card p-6" role="status">
          <p className="font-display text-2xl font-semibold">{booking.reference}</p>
          <p className="mt-1 inline-block rounded-full bg-mist px-3 py-1 text-xs font-medium uppercase">{booking.status.replace('_', ' ')}</p>
          <p className="mt-4 font-medium">{booking.plan_name} · {booking.location?.name}</p>
          <p className="text-muted">
            {niceDate(booking.start_date)}
            {booking.start_time ? `, ${booking.start_time}–${booking.end_time}` : booking.end_date !== booking.start_date ? ` to ${niceDate(booking.end_date)}` : ''}
          </p>
          <p className="mt-2">{rupees(booking.amount)} · {booking.payment_status}</p>
          {booking.can_cancel && (confirming ? (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="text-sm font-medium">Cancel this booking?</span>
              <button type="button" className="btn-primary !py-2" disabled={busy} onClick={() => run('/api/bookings/cancel')}>Yes, cancel</button>
              <button type="button" className="btn-ghost !py-2" onClick={() => setConfirming(false)}>Keep it</button>
            </div>
          ) : (
            <button type="button" className="btn-ghost mt-5" onClick={() => setConfirming(true)}>Cancel booking</button>
          ))}
        </div>
      )}
    </div>
  );
}
