'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Minus, Plus } from 'lucide-react';
import { api, track, visitorId } from '@/lib/client';
import { AgreeBox } from './AgreeBox';
import { PER_SEAT, mapLink, niceDate, priceSuffix, rupees, todayIST, waHref } from '@/lib/format';
import type { Site } from '@/lib/types';

type Props = Pick<Site, 'brands' | 'locations' | 'plans' | 'booking'> & { whatsapp: string };

const UNIT = { day: 'day', hour: 'hour', month: 'month', year: 'year', quote: '' };
const MAX = { day: 30, hour: 12, month: 12, year: 3, quote: 1 };

export function BookingForm({ brands, locations, plans, booking, whatsapp }: Props) {
  const params = useSearchParams();
  const initialPlan = plans.find((p) => p.id === Number(params.get('plan')));
  const initialLocation =
    locations.find((l) => l.id === Number(params.get('location'))) ||
    locations.find((l) => !initialPlan?.brand_id || l.brand_id === initialPlan.brand_id) ||
    locations[0];

  const [locationId, setLocationId] = useState(initialLocation?.id);
  const [planId, setPlanId] = useState(initialPlan?.id);
  const [date, setDate] = useState(params.get('date') || '');
  const [time, setTime] = useState('10:00');
  const [quantity, setQuantity] = useState(1);
  const [seats, setSeats] = useState(1);
  const [codeInput, setCodeInput] = useState(params.get('code') || '');
  const [code, setCode] = useState(params.get('code') || '');
  const [quote, setQuote] = useState<any>(null);
  const [quoteError, setQuoteError] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<any>(null);
  const started = useRef(false);

  const location = locations.find((l) => l.id === locationId);
  const available = plans.filter((p) => p.billing_unit !== 'quote' && (!p.brand_id || p.brand_id === location?.brand_id));
  const plan = available.find((p) => p.id === planId) || available.find((p) => p.kind === initialPlan?.kind) || available[0];
  const unit = plan?.billing_unit || 'day';

  // Today, unless the centres have already closed for the day.
  useEffect(() => {
    const now = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });
    const day = now < booking.close_time ? todayIST() : new Date(Date.parse(`${todayIST()}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
    setDate((d) => d || day);
  }, [booking.close_time]);

  const times = useMemo(() => {
    const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
    const out: string[] = [];
    for (let m = minutes(booking.open_time); m < minutes(booking.close_time); m += 30) {
      out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
    }
    return out;
  }, [booking.open_time, booking.close_time]);

  const request = {
    plan_id: plan?.id, location_id: locationId, start_date: date,
    start_time: unit === 'hour' ? time : '', quantity: Math.min(quantity, MAX[unit]), seats, offer_code: code,
  };
  const requestKey = JSON.stringify(request);

  // Live price and availability, from the server.
  useEffect(() => {
    if (!date || !plan) return;
    let stale = false;
    setQuoteError('');
    const timer = setTimeout(() => {
      api('/api/quote', JSON.parse(requestKey))
        .then((q) => { if (!stale) setQuote({ ...q, key: requestKey }); })
        .catch((err) => { if (!stale) { setQuote(null); setQuoteError(err.message); } });
    }, 250);
    return () => { stale = true; clearTimeout(timer); };
  }, [requestKey, date, plan]);

  const ready = quote?.key === requestKey && quote.available && !quote.offer_error && !quoteError;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setError('');
    try {
      const form = Object.fromEntries(new FormData(event.currentTarget));
      setDone(await api('/api/bookings', { ...request, ...form, visitor_id: visitorId() }));
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  if (done) {
    const when = `${niceDate(done.start_date)}${done.start_time ? `, ${done.start_time}–${done.end_time}` : done.end_date !== done.start_date ? ` to ${niceDate(done.end_date)}` : ''}`;
    return (
      <div className="card mx-auto max-w-xl p-8 text-center" role="status">
        <CheckCircle2 className="mx-auto size-14 text-[#1fa855]" aria-hidden />
        <h2 className="mt-4 text-3xl font-extrabold">{done.status === 'confirmed' ? 'You are booked' : 'Booking received'}</h2>
        <p className="mt-2 text-muted">{booking.success_message}</p>
        <p className="mt-6 text-xs font-medium uppercase tracking-wider text-muted">Your reference</p>
        <p className="font-display text-4xl font-semibold tracking-wide text-accent-dark">{done.reference}</p>
        <dl className="mt-6 space-y-2 rounded-xl bg-paper p-5 text-left text-sm">
          <Row label="Plan" value={done.plan_name} />
          <Row label="Centre" value={`${done.location.name}, ${done.location.area}`} />
          <Row label="When" value={when} />
          <Row label="Pay at centre" value={rupees(done.amount)} />
        </dl>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a className="btn-primary" target="_blank" rel="noopener noreferrer" data-track="Booking: WhatsApp confirm"
            href={waHref(whatsapp, `Hi, I booked ${done.plan_name} at ${done.location.name} on ${when}. Reference ${done.reference}.`)}>
            Send on WhatsApp
          </a>
          <a className="btn-ghost" target="_blank" rel="noopener noreferrer" href={mapLink(done.location.map_query || done.location.address)}>Directions</a>
          <Link className="btn-ghost" href={`/manage-booking?reference=${done.reference}`}>Manage booking</Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      onFocus={(e) => {
        if (!started.current && (e.target as HTMLElement).matches('input[name]')) { started.current = true; track('booking_started', plan?.name); }
      }}
      className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]"
    >
      <div className="space-y-6">
        <fieldset className="card p-6">
          <legend className="sr-only">Choose a centre</legend>
          <h2 className="text-xl font-extrabold">1. Choose a centre</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {locations.map((l) => (
              <Choice key={l.id} name="centre" checked={l.id === locationId} onChange={() => setLocationId(l.id)}
                title={l.name} sub={`${l.area} · ${brands.find((b) => b.id === l.brand_id)?.name ?? ''}`} />
            ))}
          </div>
        </fieldset>

        <fieldset className="card p-6">
          <legend className="sr-only">Pick a plan</legend>
          <h2 className="text-xl font-extrabold">2. Pick a plan</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {available.map((p) => (
              <Choice key={p.id} name="plan" checked={p.id === plan?.id} onChange={() => { setPlanId(p.id); setQuantity(1); }}
                title={p.name} sub={`${rupees(p.price)}${priceSuffix(p)}`} />
            ))}
          </div>
        </fieldset>

        <div className="card p-6">
          <h2 className="text-xl font-extrabold">3. When</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label><span className="label">{unit === 'month' || unit === 'year' ? 'Start date' : 'Date'}</span>
              <input type="date" required className="field" min={todayIST()} value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            {unit === 'hour' && (
              <label><span className="label">Start time</span>
                <select className="field" value={time} onChange={(e) => setTime(e.target.value)}>{times.map((t) => <option key={t}>{t}</option>)}</select>
              </label>
            )}
            <Stepper label={`How many ${UNIT[unit]}s`} value={Math.min(quantity, MAX[unit])} max={MAX[unit]} onChange={setQuantity} />
            {plan && PER_SEAT.has(plan.kind) && <Stepper label="Seats" value={seats} max={100} onChange={setSeats} />}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-xl font-extrabold">4. Your details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label><span className="label">Name *</span><input name="name" required minLength={2} autoComplete="name" className="field" /></label>
            <label><span className="label">Phone *</span><input name="phone" type="tel" required autoComplete="tel" placeholder="10 digit mobile" className="field" /></label>
            <label><span className="label">Email</span><input name="email" type="email" autoComplete="email" className="field" /></label>
            <label><span className="label">Company</span><input name="company" autoComplete="organization" className="field" /></label>
            <label className="sm:col-span-2"><span className="label">Notes</span><textarea name="notes" rows={3} className="field" /></label>
            <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
          </div>
        </div>
      </div>

      <aside className="card p-6 lg:sticky lg:top-24">
        <h2 className="text-xl font-extrabold">Summary</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <Row label="Centre" value={location?.name} />
          <Row label="Plan" value={plan?.name} />
          <Row label="Date" value={date ? niceDate(date) : '—'} />
          {quote && unit !== 'hour' && quote.end_date !== quote.start_date && <Row label="Until" value={niceDate(quote.end_date)} />}
          {quote && unit === 'hour' && <Row label="Time" value={`${quote.start_time} – ${quote.end_time}`} />}
        </dl>

        <div className="mt-5 flex gap-2">
          <input aria-label="Offer code" placeholder="Offer code" className="field !py-2 uppercase" value={codeInput} onChange={(e) => setCodeInput(e.target.value)} />
          <button type="button" className="btn-ghost !px-4 !py-2" onClick={() => setCode(codeInput.trim())}>Apply</button>
        </div>
        {quote?.offer_error && <p role="alert" className="mt-2 text-xs font-medium text-rose-600">{quote.offer_error} <button type="button" className="underline" onClick={() => { setCode(''); setCodeInput(''); }}>Remove</button></p>}

        <div className="mt-5 border-t border-ink/10 pt-4" aria-live="polite">
          {quote && (
            <dl className="space-y-2 text-sm">
              <Row label="Subtotal" value={rupees(quote.subtotal)} />
              {quote.discount > 0 && <Row label={quote.offer_title || 'Discount'} value={`− ${rupees(quote.discount)}`} />}
              {quote.tax > 0 && <Row label={`Tax (${booking.tax_percent}%)`} value={rupees(quote.tax)} />}
              <div className="flex items-baseline justify-between pt-2"><dt className="font-semibold">Total</dt><dd className="font-display text-3xl font-semibold">{rupees(quote.amount)}</dd></div>
            </dl>
          )}
          {quote && !quote.available && <p className="mt-3 text-sm font-medium text-rose-600">{quote.remaining ? `Only ${quote.remaining} left for this slot.` : 'Fully booked. Try another date or centre.'}</p>}
          {quote?.available && quote.remaining !== null && <p className="mt-3 text-sm font-medium text-accent-dark">{quote.remaining} {quote.pool === 'meeting' || quote.pool === 'manager' ? 'room' : 'seat'}{quote.remaining === 1 ? '' : 's'} left for this slot.</p>}
          {quoteError && <p className="mt-3 text-sm font-medium text-rose-600">{quoteError}</p>}
          {!quote && !quoteError && <p className="text-sm text-muted">Checking availability…</p>}
        </div>

        {error && <p role="alert" className="mt-4 text-sm font-medium text-rose-600">{error}</p>}
        <AgreeBox className="mt-5" />
        <button type="submit" disabled={!ready || sending} className="btn-primary mt-4 w-full" data-track="Booking: Confirm">{sending ? 'Booking…' : 'Confirm booking'}</button>
        <p className="mt-3 text-center text-xs text-muted">No online payment. Pay at the centre.</p>
      </aside>
    </form>
  );
}

function Row({ label, value }: { label: string; value?: string }) {
  return <div className="flex justify-between gap-4"><dt className="text-muted">{label}</dt><dd className="text-right font-medium">{value}</dd></div>;
}

function Choice({ name, checked, onChange, title, sub }: { name: string; checked: boolean; onChange: () => void; title: string; sub: string }) {
  return (
    <label className={`cursor-pointer rounded-lg border-2 p-4 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-navy ${checked ? 'border-navy bg-navy text-white [&_span]:text-white' : 'border-transparent bg-white hover:border-navy'}`}>
      <input type="radio" name={`choice-${name}`} checked={checked} onChange={onChange} className="sr-only" />
      <span className="block font-medium">{title}</span>
      <span className="mt-0.5 block text-sm text-muted">{sub}</span>
    </label>
  );
}

function Stepper({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (n: number) => void }) {
  return (
    <div role="group" aria-label={label}>
      <span className="label">{label}</span>
      <div className="flex items-center justify-between rounded-xl border border-ink/15 bg-white p-1.5">
        <button type="button" className="rounded-lg bg-mist p-2 disabled:opacity-40" disabled={value <= 1} onClick={() => onChange(value - 1)} aria-label={`Decrease: ${label}`}><Minus className="size-4" /></button>
        <output className="font-medium">{value}</output>
        <button type="button" className="rounded-lg bg-mist p-2 disabled:opacity-40" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`Increase: ${label}`}><Plus className="size-4" /></button>
      </div>
    </div>
  );
}
