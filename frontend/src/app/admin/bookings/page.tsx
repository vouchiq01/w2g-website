'use client';
import { useEffect, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { admin, useAdmin } from '@/lib/admin';
import { niceDate, rupees, todayIST, waHref } from '@/lib/format';
import { useUser } from '@/components/admin/Shell';
import { Badge, Modal, State, Title, btn, panel } from '@/components/admin/ui';

const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled', 'no_show'];
const PAYMENTS = ['unpaid', 'paid', 'refunded'];

export default function Bookings() {
  const [filter, setFilter] = useState({ search: '', status: '', location_id: '', from: '', to: '' });
  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get('status');
    if (status) setFilter((f) => ({ ...f, status }));
  }, []);
  const query = new URLSearchParams(Object.entries(filter).filter(([, v]) => v)).toString();
  const { data, error, reload } = useAdmin<any[]>(`/bookings?${query}`, 60000);
  const locations = useAdmin<any[]>('/content/locations').data || [];
  const [editing, setEditing] = useState<any>(null);
  const [creating, setCreating] = useState(false);
  const [actionError, setActionError] = useState('');
  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setFilter({ ...filter, [key]: e.target.value });

  async function change(id: number, body: object) {
    setActionError('');
    try {
      await admin.patch(`/bookings/${id}`, body);
      await reload();
    } catch (err) {
      setActionError((err as Error).message);
    }
  }

  return (
    <>
      <Title title="Bookings" sub="Confirm, mark paid, add walk-ins and export.">
        <button type="button" className={`${btn} btn-ghost`} onClick={() => admin.download(`/bookings.csv?${query}`, 'w2g-bookings.csv').catch((e) => setActionError(e.message))}><Download className="size-4" aria-hidden />Export CSV</button>
        <button type="button" className={`${btn} btn-primary`} onClick={() => setCreating(true)}><Plus className="size-4" aria-hidden />New booking</button>
      </Title>

      <div className="mb-4 grid gap-2 sm:grid-cols-5">
        <input className="field !py-2" placeholder="Search name, phone, ref" value={filter.search} onChange={set('search')} />
        <select aria-label="Status" className="field !py-2" value={filter.status} onChange={set('status')}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select>
        <select aria-label="Centre" className="field !py-2" value={filter.location_id} onChange={set('location_id')}><option value="">All centres</option>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        <input aria-label="From date" type="date" className="field !py-2" value={filter.from} onChange={set('from')} />
        <input aria-label="To date" type="date" className="field !py-2" value={filter.to} onChange={set('to')} />
      </div>

      <State error={error || actionError} loading={!data} />
      {data && (
        <div className={`${panel} overflow-x-auto`}>
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-ink/10 text-xs uppercase tracking-wider text-muted">
              <tr>{['Reference', 'Customer', 'Plan', 'When', 'Amount', 'Status', 'Payment', ''].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {data.length === 0 && <tr><td colSpan={8} className="p-6 text-center text-muted">No bookings match.</td></tr>}
              {data.map((b) => (
                <tr key={b.id} className="align-top">
                  <td className="px-3 py-3 font-medium">{b.reference}<span className="block text-xs font-normal text-muted">{b.source}</span></td>
                  <td className="px-3 py-3">{b.name}<span className="block text-muted">{b.phone}</span></td>
                  <td className="px-3 py-3">{b.plan_name}{b.seats > 1 ? ` × ${b.seats}` : ''}<span className="block text-muted">{b.location_name}</span></td>
                  <td className="px-3 py-3 whitespace-nowrap">{niceDate(b.start_date)}<span className="block text-muted">{b.start_time ? `${b.start_time}–${b.end_time}` : b.end_date !== b.start_date ? `to ${niceDate(b.end_date)}` : ''}</span></td>
                  <td className="px-3 py-3 font-medium">{rupees(b.amount)}</td>
                  <td className="px-3 py-3">
                    <select aria-label={`Status of ${b.reference}`} className="rounded-lg border border-ink/15 bg-white px-2 py-1" value={b.status} onChange={(e) => change(b.id, { status: e.target.value })}>
                      {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                    <span className="mt-1 block"><Badge value={b.status} /></span>
                  </td>
                  <td className="px-3 py-3">
                    <select aria-label={`Payment of ${b.reference}`} className="rounded-lg border border-ink/15 bg-white px-2 py-1" value={b.payment_status} onChange={(e) => change(b.id, { payment_status: e.target.value })}>
                      {PAYMENTS.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-3"><button type="button" className="font-medium text-accent-dark" onClick={() => setEditing(b)}>Open</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && <Details booking={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      {creating && <NewBooking locations={locations} onClose={() => setCreating(false)} onSaved={() => { setCreating(false); reload(); }} />}
    </>
  );
}

function Details({ booking, onClose, onSaved }: { booking: any; onClose: () => void; onSaved: () => void }) {
  const user = useUser();
  const [form, setForm] = useState({ name: booking.name, phone: booking.phone, email: booking.email, company: booking.company, amount: booking.amount, payment_method: booking.payment_method, admin_notes: booking.admin_notes });
  const [error, setError] = useState('');
  const run = (work: () => Promise<unknown>) => work().then(onSaved).catch((e) => setError(e.message));
  return (
    <Modal title={booking.reference} onClose={onClose}>
      <p className="text-sm text-muted">{booking.plan_name} · {booking.location_name} · {niceDate(booking.start_date)} {booking.start_time}</p>
      {booking.notes && <p className="mt-2 rounded-xl bg-mist p-3 text-sm">Customer note: {booking.notes}</p>}
      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); run(() => admin.patch(`/bookings/${booking.id}`, form)); }}>
        {(['name', 'phone', 'email', 'company', 'amount', 'payment_method'] as const).map((key) => (
          <label key={key}><span className="label">{key.replace('_', ' ')}</span><input className="field" type={key === 'amount' ? 'number' : 'text'} step="0.01" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>
        ))}
        <label className="sm:col-span-2"><span className="label">Staff notes</span><textarea rows={3} className="field" value={form.admin_notes} onChange={(e) => setForm({ ...form, admin_notes: e.target.value })} /></label>
        <State error={error} />
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button className={`${btn} btn-primary`}>Save</button>
          <a className={`${btn} btn-ghost`} target="_blank" rel="noopener noreferrer" href={waHref(booking.phone.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1'), `Hi ${booking.name}, about your Work2Gather booking ${booking.reference}:`)}>WhatsApp</a>
          {user?.role === 'owner' && <button type="button" className={`${btn} text-rose-600`} onClick={() => { if (confirm('Delete this booking permanently?')) run(() => admin.del(`/bookings/${booking.id}`)); }}>Delete</button>}
        </div>
      </form>
    </Modal>
  );
}

function NewBooking({ locations, onClose, onSaved }: { locations: any[]; onClose: () => void; onSaved: () => void }) {
  const plans = (useAdmin<any[]>('/content/plans').data || []).filter((p) => p.active && p.billing_unit !== 'quote');
  const [locationId, setLocation] = useState('');
  const [planId, setPlan] = useState('');
  const [error, setError] = useState('');
  const location = locations.find((l) => String(l.id) === locationId);
  const offered = plans.filter((p) => !p.brand_id || p.brand_id === location?.brand_id);
  const plan = offered.find((p) => String(p.id) === planId);

  return (
    <Modal title="New booking (walk-in or phone)" onClose={onClose}>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
        e.preventDefault();
        setError('');
        admin.post('/bookings', Object.fromEntries(new FormData(e.currentTarget))).then(onSaved).catch((err) => setError(err.message));
      }}>
        <label><span className="label">Centre</span><select name="location_id" required className="field" value={locationId} onChange={(e) => setLocation(e.target.value)}><option value="">Choose…</option>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
        <label><span className="label">Plan</span><select name="plan_id" required className="field" value={planId} onChange={(e) => setPlan(e.target.value)}><option value="">Choose…</option>{offered.map((p) => <option key={p.id} value={p.id}>{p.name} · {rupees(p.price)}/{p.billing_unit}</option>)}</select></label>
        <label><span className="label">Date</span><input name="start_date" type="date" required className="field" defaultValue={todayIST()} /></label>
        {plan?.billing_unit === 'hour' && <label><span className="label">Start time (e.g. 10:00)</span><input name="start_time" type="time" step={1800} required className="field" /></label>}
        <label><span className="label">Duration ({plan?.billing_unit || 'units'}s)</span><input name="quantity" type="number" min={1} defaultValue={1} className="field" /></label>
        <label><span className="label">Seats</span><input name="seats" type="number" min={1} defaultValue={1} className="field" /></label>
        <label><span className="label">Name</span><input name="name" required className="field" /></label>
        <label><span className="label">Phone</span><input name="phone" required className="field" /></label>
        <label><span className="label">Payment</span><select name="payment_status" className="field">{PAYMENTS.map((p) => <option key={p}>{p}</option>)}</select></label>
        <label><span className="label">Method</span><select name="payment_method" className="field">{['', 'Cash', 'UPI', 'Card', 'Bank transfer'].map((m) => <option key={m}>{m}</option>)}</select></label>
        <div className="sm:col-span-2"><State error={error} /><button className={`${btn} btn-primary`}>Create booking</button></div>
      </form>
    </Modal>
  );
}
