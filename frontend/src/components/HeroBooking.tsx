'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, CheckCircle2 } from 'lucide-react';
import { api, track, visitorId } from '@/lib/client';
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

  const shell = 'glass-dark rounded-[1.75rem]';

  if (done) {
    return (
      <div id="book" className={`${shell} flex scroll-mt-24 flex-col justify-center p-7 sm:p-9`} role="status">
        <CheckCircle2 className="size-10 text-teal-300" aria-hidden />
        <p className="mt-4 text-sm font-medium text-teal-200">{done.status === 'confirmed' ? 'You are booked' : 'Booking received'}</p>
        <p className="mt-1 font-display text-4xl font-semibold tracking-tight">{done.reference}</p>
        <p className="mt-4 text-white/80">
          {done.seats} day pass{done.seats > 1 ? 'es' : ''} at {done.location.name} on {niceDate(done.start_date)}.
          <br />Pay {rupees(done.amount)} at the centre.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a className="btn-white" target="_blank" rel="noopener noreferrer" data-track="Hero booking: WhatsApp"
            href={waHref(whatsapp, `Hi, I booked a day pass at ${done.location.name} on ${niceDate(done.start_date)}. Reference ${done.reference}.`)}>
            Send on WhatsApp
          </a>
          <a className="btn-light" target="_blank" rel="noopener noreferrer" href={mapLink(done.location.map_query || done.location.address)}>Directions</a>
        </div>
        <button type="button" className="mt-5 self-start text-sm text-white/60 underline underline-offset-4" onClick={() => setDone(null)}>Book another pass</button>
      </div>
    );
  }

  const tomorrow = today && nextDay(today);
  const tab = (active: boolean) => `rounded-full px-4 py-2 text-xs font-semibold transition ${active ? 'bg-white text-ink' : 'bg-white/10 text-white hover:bg-white/20'}`;
  const input = 'w-full rounded-xl border border-white/20 bg-white/10 px-3.5 py-3 text-sm text-white placeholder:text-white/55 focus:border-white/70 focus:bg-white/15';

  return (
    <form
      id="book"
      onSubmit={submit}
      onFocus={(e) => {
        if (!started.current && (e.target as HTMLElement).matches('input[name]')) { started.current = true; track('booking_started', plan.name); }
      }}
      className={`${shell} scroll-mt-24 p-5 sm:p-6`}
    >
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl leading-none">Book a day pass</h2>
          <p className="mt-1.5 text-xs text-white/65">Reserve now, pay at the centre</p>
          {plan.original_price && plan.original_price > plan.price ? <p className="deal-chip mt-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"><span className="pulse-dot" />SAVE {Math.round((1 - plan.price / plan.original_price) * 100)}% TODAY</p> : null}
        </div>
        <p className="text-right font-display text-4xl font-bold leading-none text-amber-300">
          {plan.original_price && plan.original_price > plan.price ? <s className="mr-1.5 text-sm font-normal text-white/45">{rupees(plan.original_price)}</s> : null}
          {rupees(plan.price)}
        </p>
      </div>

      <div className="mt-5 flex items-center gap-2" role="group" aria-label="Date">
        <button type="button" className={tab(date === today)} aria-pressed={date === today} onClick={() => setDate(today)}>Today</button>
        <button type="button" className={tab(date === tomorrow)} aria-pressed={date === tomorrow} onClick={() => setDate(tomorrow)}>Tomorrow</button>
        <input type="date" aria-label="Another date" min={today} value={date} onChange={(e) => e.target.value && setDate(e.target.value)}
          className={`min-w-0 flex-1 rounded-full border bg-white/10 px-3 py-2 text-xs text-white [color-scheme:dark] ${date && date !== today && date !== tomorrow ? 'border-white/70' : 'border-white/20'}`} />
      </div>

      <fieldset className="mt-4">
        <legend className="text-xs font-semibold text-teal-200">Seats left {date === today ? 'today' : date ? `on ${niceDate(date)}` : ''}</legend>
        <div className="mt-2 space-y-1.5" aria-live="polite">
          {locations.map((l) => {
            const info = seatsFor(l.id);
            if (current && !info) return null;
            const full = info?.left === 0;
            const low = !!info && info.left > 0 && info.left <= 5;
            const share = info && info.total ? Math.max(4, Math.round((info.left / info.total) * 100)) : 0;
            return (
              <label key={l.id} className={`block rounded-2xl border px-3.5 py-2.5 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-white ${picked === l.id ? 'border-white/70 bg-white/20' : 'border-white/10 bg-white/5 hover:bg-white/10'} ${full ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}>
                <input type="radio" name="centre" className="sr-only" checked={picked === l.id} disabled={full} onChange={() => setChosen(l.id)} />
                <span className="flex items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{l.name}</span>
                    <span className="block text-xs text-white/55">{l.area}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    {!info ? <span className="text-xs text-white/40">…</span> : full ? <span className="text-xs font-semibold">Full</span> : (
                      <>
                        <span className={`text-xl font-semibold leading-none ${low ? 'text-amber-300' : 'text-white'}`}>{info.left}</span>
                        <span className="ml-1 text-xs text-white/55">of {info.total}</span>
                      </>
                    )}
                  </span>
                </span>
                {info && !full && <span aria-hidden className="mt-2 block h-1 overflow-hidden rounded-full bg-white/15"><span className={`grow block h-full rounded-full ${low ? 'bg-amber-300' : 'bg-teal-300'}`} style={{ width: `${share}%` }} /></span>}
              </label>
            );
          })}
        </div>
      </fieldset>

      {current && current.centres.length === 0 && <p className="mt-3 text-sm text-amber-200">{current.message || 'Day passes are not available on this date.'}</p>}
      {loadError && <p role="alert" className="mt-3 text-sm text-amber-200">{loadError}</p>}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <input name="name" required minLength={2} autoComplete="name" aria-label="Your name" placeholder="Your name" className={input} />
        <input name="phone" type="tel" required autoComplete="tel" aria-label="Mobile number" placeholder="Mobile number" className={input} />
        <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      </div>

      {error && <p role="alert" className="mt-3 text-sm text-amber-200">{error}</p>}

      <div className="mt-2 flex gap-2">
        <div className="flex items-center rounded-full border border-white/20 bg-white/10" role="group" aria-label="Number of passes">
          <button type="button" className="rounded-full p-3 disabled:opacity-30" disabled={count <= 1} onClick={() => setSeats(count - 1)} aria-label="One pass fewer"><Minus className="size-4" /></button>
          <output className="w-5 text-center text-sm font-semibold">{count}</output>
          <button type="button" className="rounded-full p-3 disabled:opacity-30" disabled={count >= left} onClick={() => setSeats(count + 1)} aria-label="One more pass"><Plus className="size-4" /></button>
        </div>
        <button type="submit" disabled={!location || !left || sending} className="btn-deal flex-1 !py-3.5" data-track="Hero booking: Reserve">
          {sending ? 'Booking…' : `Reserve · ${rupees(amount)}`}
        </button>
      </div>

      <p className="mt-3 text-center text-xs text-white/65">
        Need a desk, cabin or meeting room? <Link href="/book" className="font-medium text-white underline underline-offset-4">See all options</Link>
      </p>
    </form>
  );
}
