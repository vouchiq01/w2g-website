'use client';
import Link from 'next/link';
import { useAdmin } from '@/lib/admin';
import { niceDate, rupees } from '@/lib/format';
import { Badge, State, Title, panel } from '@/components/admin/ui';

const POOLS: Record<string, string> = { flex: 'Open seats', dedicated: 'Dedicated', cabin: 'Cabin seats', manager: 'Manager cabins', meeting: 'Meeting rooms' };

export default function Dashboard() {
  const { data, error } = useAdmin('/dashboard', 30000);
  if (!data) return <State error={error} loading />;
  const { counts, system, arrivals, recent, occupancy } = data;
  const tiles: [string, string | number, string][] = [
    ['On the website now', counts.live, '/admin/analytics'],
    ['Visitors today', counts.visitors_today, '/admin/analytics'],
    ['Bookings to confirm', counts.pending, '/admin/bookings?status=pending'],
    ['Active today', counts.active_today, '/admin/bookings'],
    ['New enquiries', counts.new_enquiries, '/admin/enquiries'],
    ['Booked this month', rupees(counts.month_value), '/admin/bookings'],
    ['Paid this month', rupees(counts.month_paid), '/admin/bookings'],
  ];
  return (
    <>
      <Title title="Dashboard" sub={niceDate(data.today)} />
      <State error={error} />
      {counts.unconfirmed_prices > 0 && (
        <Link href="/admin/content/plans" className="mb-4 block rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm">
          <b>{counts.unconfirmed_prices} prices are not checked yet.</b> They are starting estimates. Open Plans & rates, correct each one and tick “I have checked this price”.
        </Link>
      )}
      {(!system.openai || !system.storage || system.database !== 'Supabase') && (
        <div className="mb-4 rounded-2xl border border-ink/10 bg-white p-4 text-sm text-muted">
          <b className="text-ink">Setup:</b>{' '}
          {[!system.openai && 'add OPENAI_API_KEY to turn on the auto blog', !system.storage && 'add Supabase storage keys for photo uploads', system.database !== 'Supabase' && 'using a local database'].filter(Boolean).join(' · ')}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map(([label, value, href]) => (
          <Link key={label} href={href} className={`${panel} p-4 hover:border-coral`}>
            <p className="text-xs font-bold uppercase tracking-wider text-muted">{label}</p>
            <p className="mt-2 text-2xl font-extrabold">{value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className={`${panel} p-5`}>
          <h2 className="text-lg font-semibold">Arriving today</h2>
          <BookingList rows={arrivals} empty="No arrivals today." />
        </section>
        <section className={`${panel} p-5`}>
          <h2 className="text-lg font-semibold">Latest bookings</h2>
          <BookingList rows={recent} empty="No bookings yet." />
        </section>
      </div>

      <section className={`${panel} mt-6 p-5`}>
        <h2 className="text-lg font-semibold">Occupancy today</h2>
        <div className="mt-4 grid gap-x-8 gap-y-3 md:grid-cols-2">
          {occupancy.map((o: any) => (
            <div key={`${o.location}-${o.pool}`} className="text-sm">
              <div className="flex justify-between gap-2"><span>{o.location} · {POOLS[o.pool] || o.pool}</span><b>{o.used}/{o.units}</b></div>
              <div className="mt-1 h-2 rounded-full bg-sand"><div className="h-2 rounded-full bg-plum" style={{ width: `${o.units ? Math.min(100, (o.used / o.units) * 100) : 0}%` }} /></div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function BookingList({ rows, empty }: { rows: any[]; empty: string }) {
  if (!rows.length) return <p className="mt-3 text-sm text-muted">{empty}</p>;
  return (
    <ul className="mt-2 divide-y divide-ink/8 text-sm">
      {rows.map((b) => (
        <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
          <span className="min-w-0"><b>{b.name}</b> · {b.plan_name}<span className="block truncate text-muted">{b.location_name} · {niceDate(b.start_date)} {b.start_time}</span></span>
          <span className="text-right"><Badge value={b.status} /><span className="block text-muted">{rupees(b.amount)}</span></span>
        </li>
      ))}
    </ul>
  );
}
