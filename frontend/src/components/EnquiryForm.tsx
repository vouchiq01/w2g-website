'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { api, visitorId } from '@/lib/client';
import { AgreeBox } from './AgreeBox';

export function EnquiryForm({ locations, interests }: { locations: { id: number; name: string }[]; interests: string[] }) {
  const params = useSearchParams();
  const [interest, setInterest] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  const asked = params.get('interest');
  useEffect(() => { if (asked) setInterest(asked); }, [asked]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState('sending');
    setError('');
    try {
      const form = Object.fromEntries(new FormData(event.currentTarget));
      await api('/api/enquiries', { ...form, seats: form.seats || undefined, location_id: form.location_id || undefined, visitor_id: visitorId() });
      setState('sent');
    } catch (err) {
      setError((err as Error).message);
      setState('idle');
    }
  }

  if (state === 'sent') {
    return (
      <div className="card p-8 text-center" role="status">
        <CheckCircle2 className="mx-auto size-12 text-[#1fa855]" aria-hidden />
        <h2 className="mt-4 text-2xl font-extrabold">Thank you</h2>
        <p className="mt-2 text-muted">We have your message and will call you back soon.</p>
      </div>
    );
  }

  const options = interest && !interests.includes(interest) ? [interest, ...interests] : interests;
  return (
    <form onSubmit={submit} className="card grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
      <h2 className="text-2xl font-extrabold sm:col-span-2">Request a call back</h2>
      <label><span className="label">Name *</span><input name="name" required minLength={2} autoComplete="name" className="field" /></label>
      <label><span className="label">Phone *</span><input name="phone" required type="tel" autoComplete="tel" className="field" /></label>
      <label><span className="label">Email</span><input name="email" type="email" autoComplete="email" className="field" /></label>
      <label><span className="label">Company</span><input name="company" autoComplete="organization" className="field" /></label>
      <label><span className="label">Interested in</span>
        <select name="interest" className="field" value={interest} onChange={(e) => setInterest(e.target.value)}>
          <option value="">Choose…</option>
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
      </label>
      <label><span className="label">Number of seats</span><input name="seats" type="number" min={1} max={1000} className="field" /></label>
      <label className="sm:col-span-2"><span className="label">Preferred centre</span>
        <select name="location_id" className="field"><option value="">Any</option>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
      </label>
      <label className="sm:col-span-2"><span className="label">Message</span><textarea name="message" rows={4} className="field" /></label>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {error && <p role="alert" className="text-sm font-medium text-rose-600 sm:col-span-2">{error}</p>}
      <AgreeBox className="sm:col-span-2" />
      <button type="submit" disabled={state === 'sending'} className="btn-primary sm:col-span-2">{state === 'sending' ? 'Sending…' : 'Send enquiry'}</button>
    </form>
  );
}
