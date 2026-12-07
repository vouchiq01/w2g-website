'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Location, Plan } from '@/lib/types';
import { todayIST, rupees, priceSuffix } from '@/lib/format';

export function QuickBook({ locations, plans }: { locations: Location[]; plans: Plan[] }) {
  const router = useRouter();
  const [locationId, setLocation] = useState(locations[0]?.id);
  const location = locations.find((l) => l.id === locationId);
  const available = plans.filter((p) => p.billing_unit !== 'quote' && (!p.brand_id || p.brand_id === location?.brand_id));
  const [planId, setPlan] = useState<number>();
  const plan = available.find((p) => p.id === planId) || available[0];
  const [date, setDate] = useState('');

  return (
    <form
      className="card grid gap-3 p-4 text-ink sm:grid-cols-2 lg:grid-cols-[1.3fr_1.3fr_1fr_auto] lg:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/book?location=${locationId}&plan=${plan?.id}${date ? `&date=${date}` : ''}`);
      }}
    >
      <label><span className="label">Centre</span>
        <select className="field" value={locationId} onChange={(e) => setLocation(Number(e.target.value))}>
          {locations.map((l) => <option key={l.id} value={l.id}>{l.name} · {l.area}</option>)}
        </select>
      </label>
      <label><span className="label">Plan</span>
        <select className="field" value={plan?.id} onChange={(e) => setPlan(Number(e.target.value))}>
          {available.map((p) => <option key={p.id} value={p.id}>{p.name} · {rupees(p.price)}{priceSuffix(p)}</option>)}
        </select>
      </label>
      <label><span className="label">Date</span>
        <input type="date" className="field" min={todayIST()} value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <button type="submit" className="btn-primary !rounded-xl" data-track="Hero: Check availability">Check availability</button>
    </form>
  );
}
