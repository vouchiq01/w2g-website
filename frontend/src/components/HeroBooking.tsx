'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Minus, Plus, CheckCircle2 } from 'lucide-react';
import { api, track, visitorId } from '@/lib/client';
import { AgreeBox } from './AgreeBox';
import { mapLink, niceDate, rupees, todayIST, waHref } from '@/lib/format';
import type { Location, Plan } from '@/lib/types';

type Availability = { date: string; today: string; plan_id: number | null; message: string; centres: { location_id: number; total: number; left: number }[] };

const nextDay = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);

// Day pass booking on the first screen, with live seats left at every centre.
export function HeroBooking({ locations, plan, whatsapp }: { locations: Location[]; plan: Plan; whatsapp: string }) {
  const [today, setToday] = useState('');
  const [date, setDate] = useState('');
  const [data, setData] = useState<Availability | null>(null);
  const [loadError, setLoadError] = useState('');
  const [chosen, setChosen] = useState<number>();
  const [seats, setSeats] = useState(1);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<any>(null);
  const started = useRef(false);

  useEffect(() => {
    setToday(todayIST());
    setDate(todayIST());
  }, []);

  const load = useCallback(async (day: string) => {
    try {
      const next = await api<Availability>(`/api/availability/day-pass?date=${day}`);
      setData(next);
      setLoadError('');
      // After closing time there is nothing to sell today, so move on to tomorrow.
      if (day === todayIST() && next.centres.length === 0 && next.message) setDate(nextDay(day));
    } catch (err) {
      setLoadError((err as Error).message);
    }
  }, []);

  // Fetch for the chosen date, then keep the count fresh while the page is open.
  useEffect(() => {
    if (!date) return;
    load(date);
    const timer = setInterval(() => { if (!document.hidden) load(date); }, 45000);
    return () => clearInterval(timer);
  }, [date, load]);

  // The centre cards further down the page can pick a centre here.
  useEffect(() => {
    const pick = (e: Event) => setChosen((e as CustomEvent<number>).detail);
    window.addEventListener('w2g:centre', pick);
    return () => window.removeEventListener('w2g:centre', pick);
  }, []);

  const current = data?.date === date ? data : null;
  const seatsFor = (id: number) => current?.centres.find((c) => c.location_id === id);
  const picked = chosen && (!current || seatsFor(chosen)?.left) ? chosen : current?.centres.find((c) => c.left > 0)?.location_id;
  const left = picked ? seatsFor(picked)?.left ?? 0 : 0;
  const count = Math.min(seats, Math.max(1, left));
  const location = locations.find((l) => l.id === picked);

  // The server prices the booking, so tax or an automatic offer shows on the button.
  const planId = current?.plan_id;
  const quoteKey = `${planId}-${picked}-${date}-${count}`;
  const [quote, setQuote] = useState({ key: '', amount: 0 });
  useEffect(() => {
    if (!planId || !picked || !left) return;
    let stale = false;
    api('/api/quote', { plan_id: planId, location_id: picked, start_date: date, seats: count })
      .then((q) => { if (!stale) setQuote({ key: quoteKey, amount: q.amount }); })
      .catch(() => {});
    return () => { stale = true; };
  }, [quoteKey, planId, picked, date, count, left]);
  const amount = quote.key === quoteKey ? quote.amount : plan.price * count;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setError('');
    try {
      const form = Object.fromEntries(new FormData(event.currentTarget));
      setDone(await api('/api/bookings', {
        plan_id: current?.plan_id, location_id: picked, start_date: date, seats: count, quantity: 1,
        name: form.name, phone: form.phone, website: form.website, visitor_id: visitorId(),
      }));
      load(date);
    } catch (err) {
      setError((err as Error).message);
      load(date);
    } finally {
      setSending(false);
    }
  }

  const shell = 'rounded-lg bg-panel text-ink shadow-2xl shadow-black/20';

  if (done) {
    return (
      <div id="book" className={`${shell} flex scroll-mt-24 flex-col justify-center p-7 sm:p-9`} role="status">
        <CheckCircle2 className="size-10 text-emerald-600" aria-hidden />
        <p className="mt-4 text-sm font-semibold text-emerald-700">{done.status === 'confirmed' ? 'You are booked' : 'Booking received'}</p>
        <p className="mt-1 font-display text-4xl font-semibold tracking-tight">{done.reference}</p>
        <p className="mt-4 text-muted">
          {done.seats} day pass{done.seats > 1 ? 'es' : ''} at {done.location.name} on {niceDate(done.start_date)}.
          <br />Pay {rupees(done.amount)} at the centre.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a className="btn-primary" target="_blank" rel="noopener noreferrer" data-track="Hero booking: WhatsApp"
            href={waHref(whatsapp, `Hi, I booked a day pass at ${done.location.name} on ${niceDate(done.start_date)}. Reference ${done.reference}.`)}>
            Send on WhatsApp
          </a>
          <a className="btn-ghost" target="_blank" rel="noopener noreferrer" href={mapLink(done.location.map_query || done.location.address)}>Directions</a>
        </div>
        <button type="button" className="mt-5 self-start text-sm text-muted underline underline-offset-4" onClick={() => setDone(null)}>Book another pass</button>
      </div>
    );
  }

  const tomorrow = today && nextDay(today);
  const startTracking = (e: React.FocusEvent) => {
    if (!started.current && (e.target as HTMLElement).matches('input[name]')) { started.current = true; track('booking_started', plan.name); }
  };
  const pill = (active: boolean) => `rounded-full border px-4 py-2 text-sm font-semibold transition ${active ? 'border-navy bg-navy text-white' : 'border-transparent bg-white hover:border-navy'}`;
  const box = 'w-full min-w-0 rounded-full border border-transparent bg-white px-5 py-3 text-sm placeholder:text-slate-500 focus:border-navy';

  return (
    <form id="book" onSubmit={submit} onFocus={startTracking} className="relative scroll-mt-28 rounded-lg bg-panel px-4 pb-4 pt-7 text-ink shadow-2xl shadow-black/20 sm:px-7">
      <p className="absolute -top-4 left-4 rounded-full bg-accent px-6 py-1.5 text-sm font-bold text-white sm:left-7">Book your day pass</p>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Date">
          <button type="button" className={pill(date === today)} aria-pressed={date === today} onClick={() => setDate(today)}>Today</button>
          <button type="button" className={pill(date === tomorrow)} aria-pressed={date === tomorrow} onClick={() => setDate(tomorrow)}>Tomorrow</button>
          <input type="date" aria-label="Another date" min={today} value={date} onChange={(e) => e.target.value && setDate(e.target.value)}
            className={`rounded-full border bg-white px-3 py-[7px] text-sm ${date && date !== today && date !== tomorrow ? 'border-navy' : 'border-transparent'}`} />
        </div>
        <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Centre" aria-live="polite">
          {locations.map((l) => {
            const info = seatsFor(l.id);
            if (current && !info) return null;
            const full = info?.left === 0;
            return (
              <label key={l.id} className={`${pill(picked === l.id)} flex items-center gap-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-navy ${full ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}>
                <input type="radio" name="centre" className="sr-only" checked={picked === l.id} disabled={full} onChange={() => setChosen(l.id)} />
                {l.name}
                <span className={`text-xs font-bold ${picked === l.id ? 'text-lite' : info && info.left <= 5 ? 'text-orange-600' : 'text-emerald-700'}`}>{!info ? '…' : full ? 'Full' : `${info.left} left`}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto_auto]">
        <input name="name" required minLength={2} autoComplete="name" aria-label="Your name" placeholder="Your name" className={box} />
        <input name="phone" type="tel" required autoComplete="tel" aria-label="Mobile number" placeholder="Mobile number" className={box} />
        <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <div className="flex items-center justify-center rounded-full bg-white" role="group" aria-label="Number of passes">
          <button type="button" className="p-3 disabled:opacity-30" disabled={count <= 1} onClick={() => setSeats(count - 1)} aria-label="One pass fewer"><Minus className="size-4" /></button>
          <output className="w-6 text-center text-sm font-bold">{count}</output>
          <button type="button" className="p-3 disabled:opacity-30" disabled={count >= left} onClick={() => setSeats(count + 1)} aria-label="One more pass"><Plus className="size-4" /></button>
        </div>
        <button type="submit" disabled={!location || !left || sending} data-track="Hero booking: Reserve"
          className="flex items-center justify-center gap-6 rounded-full bg-deal px-8 py-3 font-extrabold transition hover:bg-deal-dark disabled:cursor-not-allowed disabled:opacity-60">
          {sending ? 'Booking…' : `Reserve · ${rupees(amount)}`}<span aria-hidden>▸</span>
        </button>
      </div>

      {current && current.centres.length === 0 && <p className="mt-2 text-sm text-red-700">{current.message || 'Day passes are not available on this date.'}</p>}
      {loadError && <p role="alert" className="mt-2 text-sm text-red-700">{loadError}</p>}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <AgreeBox className="!text-[11px]" />
        <p className="text-xs">No online payment · pay at the centre · cancel anytime</p>
      </div>
    </form>
  );
}
