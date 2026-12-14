'use client';
import { useState } from 'react';
import { useAdmin } from '@/lib/admin';
import { niceDate } from '@/lib/format';
import { Modal, State, Title, btn, panel } from '@/components/admin/ui';

const ago = (iso: string) => {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  return s < 60 ? `${s}s ago` : s < 3600 ? `${Math.round(s / 60)}m ago` : s < 86400 ? `${Math.round(s / 3600)}h ago` : `${Math.round(s / 86400)}d ago`;
};
const place = (v: any) => (v.city ? `${v.city}, ${v.country}` : 'Location unknown');
const source = (v: any) => v.utm_source || (v.referrer ? v.referrer.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] : 'Direct');

export default function Analytics() {
  const [days, setDays] = useState(7);
  const { data, error } = useAdmin(`/analytics?days=${days}`, 60000);
  const live = useAdmin<any[]>('/visitors?live=1', 15000).data;
  const recent = useAdmin<any[]>('/visitors', 60000).data;
  const [selected, setSelected] = useState<string>('');

  return (
    <>
      <Title title="Visitors & analytics" sub="Who is on the website, and what they open.">
        {[[1, 'Today'], [7, '7 days'], [30, '30 days'], [90, '90 days']].map(([value, label]) => (
          <button key={value} type="button" className={`${btn} ${days === value ? 'btn-dark' : 'btn-ghost'}`} onClick={() => setDays(Number(value))}>{label}</button>
        ))}
      </Title>
      <State error={error} loading={!data} />

      <section className={`${panel} mb-6 p-5`}>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <span className="size-2.5 rounded-full bg-emerald-500" aria-hidden />On the website now: {live?.length ?? '…'}
        </h2>
        <VisitorTable rows={live || []} onOpen={setSelected} empty="Nobody is on the site this minute." />
      </section>

      {data && (
        <>
          <div className="grid grid-cols-3 gap-3">
            {[['Visitors', data.totals.visitors], ['Visits', data.totals.sessions], ['Page views', data.totals.pageviews]].map(([label, value]) => (
              <div key={label} className={`${panel} p-4`}><p className="text-xs font-medium uppercase tracking-wider text-muted">{label}</p><p className="mt-2 text-2xl font-medium">{value}</p></div>
            ))}
          </div>

          {days > 1 && <Daily rows={data.daily} />}

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Bars title="Booking funnel" rows={[
              { label: 'Visited the site', value: data.funnel.visited },
              { label: 'Opened booking page', value: data.funnel.opened_booking },
              { label: 'Started filling details', value: data.funnel.started },
              { label: 'Completed a booking', value: data.funnel.completed },
            ]} />
            <Bars title="Pages opened" rows={data.pages} />
            <Bars title="Buttons & links clicked" rows={data.clicks} />
            <Bars title="Where visitors came from" rows={data.referrers} />
            <Bars title="Devices" rows={data.devices} />
            <Bars title="Cities" rows={data.cities} />
          </div>
        </>
      )}

      <section className={`${panel} mt-6 p-5`}>
        <h2 className="text-lg font-semibold">Recent visitors</h2>
        <VisitorTable rows={recent || []} onOpen={setSelected} empty="No visitors yet." />
      </section>
      {selected && <Journey id={selected} onClose={() => setSelected('')} />}
    </>
  );
}

function Bars({ title, rows }: { title: string; rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className={`${panel} p-5`}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {rows.length === 0 && <p className="mt-3 text-sm text-muted">No data yet.</p>}
      <ul className="mt-3 space-y-2.5 text-sm">
        {rows.map((r) => (
          <li key={r.label}>
            <div className="flex justify-between gap-3"><span className="truncate">{r.label}</span><b>{r.value}</b></div>
            <div className="mt-1 h-1.5 rounded-full bg-mist"><div className="h-1.5 rounded-full bg-ink" style={{ width: `${(r.value / max) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Daily({ rows }: { rows: { day: string; visitors: number; pageviews: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.visitors));
  return (
    <section className={`${panel} mt-6 p-5`}>
      <h2 className="text-lg font-semibold">Visitors per day</h2>
      <div className="mt-4 flex h-44 items-end gap-0.5 border-b border-ink/15" role="img" aria-label={`Visitors per day, highest ${max}`}>
        {rows.map((r) => (
          <div key={r.day} className="group relative flex h-full flex-1 items-end">
            <div className="w-full rounded-t bg-ink group-hover:bg-accent-dark" style={{ height: `${(r.visitors / max) * 100}%` }} />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs text-white group-hover:block">
              {niceDate(r.day)}: {r.visitors} visitors, {r.pageviews} views
            </span>
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-muted"><span>{niceDate(rows[0].day)}</span><span>Peak {max}</span><span>{niceDate(rows[rows.length - 1].day)}</span></div>
    </section>
  );
}

function VisitorTable({ rows, onOpen, empty }: { rows: any[]; onOpen: (id: string) => void; empty: string }) {
  if (!rows.length) return <p className="mt-3 text-sm text-muted">{empty}</p>;
  return (
    <div className="mt-3 max-h-96 overflow-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="text-xs uppercase tracking-wider text-muted"><tr>{['Visitor', 'Viewing', 'From', 'Device', 'Pages', 'Seen', ''].map((h) => <th key={h} className="py-2 pr-3">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-ink/8">
          {rows.map((v) => (
            <tr key={v.id}>
              <td className="py-2 pr-3">{v.known_as ? <b>{v.known_as}</b> : <span className="text-muted">Anonymous · {v.id.slice(0, 6)}</span>}<span className="block text-xs text-muted">{place(v)}</span></td>
              <td className="max-w-56 truncate py-2 pr-3">{v.current_path}</td>
              <td className="py-2 pr-3">{source(v)}</td>
              <td className="py-2 pr-3">{v.device} · {v.browser}</td>
              <td className="py-2 pr-3">{v.pageviews}</td>
              <td className="py-2 pr-3 whitespace-nowrap">{ago(v.last_seen)}</td>
              <td className="py-2"><button type="button" className="font-medium text-accent-dark" onClick={() => onOpen(v.id)}>Journey</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Journey({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, error } = useAdmin(`/visitors/${encodeURIComponent(id)}`);
  const names: Record<string, string> = { pageview: 'Opened', click: 'Clicked', booking_started: 'Started booking', booking_completed: 'Booked', enquiry: 'Sent enquiry' };
  return (
    <Modal title={data?.visitor.known_as || 'Visitor journey'} onClose={onClose}>
      <State error={error} loading={!data} />
      {data && (
        <>
          <p className="text-sm text-muted">{place(data.visitor)} · {data.visitor.device} {data.visitor.os} · came from {source(data.visitor)} · first seen {niceDate(data.visitor.first_seen)}</p>
          <ol className="mt-4 space-y-2 border-l-2 border-mist pl-4 text-sm">
            {data.events.map((e: any, i: number) => (
              <li key={i}><b>{names[e.type] || e.type}</b> {e.type === 'pageview' ? e.path : e.label}<span className="block text-xs text-muted">{new Date(e.created_at).toLocaleString('en-IN')}{e.type !== 'pageview' && e.path ? ` · on ${e.path}` : ''}</span></li>
            ))}
          </ol>
        </>
      )}
    </Modal>
  );
}
