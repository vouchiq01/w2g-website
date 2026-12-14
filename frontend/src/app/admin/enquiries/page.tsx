'use client';
import { useState } from 'react';
import { admin, useAdmin } from '@/lib/admin';
import { telHref } from '@/lib/format';
import { Badge, State, Title, panel } from '@/components/admin/ui';

const STATUSES = ['new', 'contacted', 'converted', 'closed'];

export default function Enquiries() {
  const { data, error, reload } = useAdmin<any[]>('/enquiries', 60000);
  const [actionError, setActionError] = useState('');
  const run = (work: Promise<unknown>) => work.then(reload).catch((e) => setActionError(e.message));
  return (
    <>
      <Title title="Enquiries" sub="Call-back requests from the website." />
      <State error={error || actionError} loading={!data} />
      {data?.length === 0 && <p className="text-muted">No enquiries yet.</p>}
      <div className="grid gap-3 xl:grid-cols-2">
        {data?.map((e) => (
          <article key={e.id} className={`${panel} p-5 text-sm`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-base font-medium">{e.name}</p>
                <p className="text-muted">{new Date(e.created_at).toLocaleString('en-IN')}</p>
              </div>
              <Badge value={e.status} />
            </div>
            <p className="mt-3"><a className="font-medium text-accent-dark" href={telHref(e.phone)}>{e.phone}</a>{e.email && <> · <a href={`mailto:${e.email}`}>{e.email}</a></>}</p>
            <p className="mt-1 text-muted">{[e.interest, e.seats && `${e.seats} seats`, e.location_name, e.company].filter(Boolean).join(' · ')}</p>
            {e.message && <p className="mt-3 whitespace-pre-wrap rounded-xl bg-mist p-3">{e.message}</p>}
            <textarea aria-label="Staff notes" className="field mt-3 !py-2" rows={2} placeholder="Staff notes (saved when you click away)" defaultValue={e.admin_notes}
              onBlur={(ev) => { if (ev.target.value !== e.admin_notes) run(admin.patch(`/enquiries/${e.id}`, { admin_notes: ev.target.value })); }} />
            <div className="mt-3 flex items-center justify-between gap-3">
              <select aria-label="Status" className="rounded-lg border border-ink/15 bg-white px-2 py-1" value={e.status} onChange={(ev) => run(admin.patch(`/enquiries/${e.id}`, { status: ev.target.value }))}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
              <button type="button" className="font-medium text-rose-600" onClick={() => { if (confirm('Delete this enquiry permanently?')) run(admin.del(`/enquiries/${e.id}`)); }}>Delete</button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
