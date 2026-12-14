'use client';
import { useEffect, useState } from 'react';
import { admin, useAdmin } from '@/lib/admin';
import { useUser } from '@/components/admin/Shell';
import { ImageField, State, Title, btn, panel } from '@/components/admin/ui';

const SECTIONS = [
  { key: 'site', title: 'Website text, contact & SEO' },
  { key: 'booking', title: 'Booking rules' },
  { key: 'blog', title: 'Auto blog' },
];
const LABELS: Record<string, string> = {
  hero_eyebrow: 'Home: small line above headline', hero_title: 'Home: headline', hero_subtitle: 'Home: subheading', hero_image_url: 'Home: background photo',
  logo_url: 'Logo (leave empty for the drawn logo)', whatsapp: 'WhatsApp number with country code', rating: 'Google rating', review_count: 'Google review count',
  seo_title: 'Home page Google title', seo_description: 'Home page Google description', seo_keywords: 'Search keywords',
  open_time: 'Opens at (HH:MM)', close_time: 'Closes at (HH:MM)', closed_weekdays: 'Closed days (e.g. sun)', max_days_ahead: 'How many days ahead can people book',
  tax_percent: 'Tax % added to bookings', auto_confirm: 'Confirm bookings automatically', success_message: 'Message after booking',
  enabled: 'Write articles automatically', every_days: 'One article every N days', auto_publish: 'Publish immediately (otherwise save as draft)', tone: 'Writing style',
};
const label = (k: string) => LABELS[k] || k.replace(/_url$/, '').replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase());

export default function Settings() {
  const { data, error } = useAdmin('/settings');
  const user = useUser();
  return (
    <>
      <Title title="Site settings" sub={user?.role === 'owner' ? 'Changes appear on the website within a couple of minutes.' : 'Only the owner can change these.'} />
      <State error={error} loading={!data} />
      {data && SECTIONS.map((s) => <Section key={s.key} id={s.key} title={s.title} initial={data[s.key]} />)}
    </>
  );
}

function Section({ id, title, initial }: { id: string; title: string; initial: Record<string, any> }) {
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState('');
  useEffect(() => setForm(initial), [initial]);
  const set = (k: string, v: unknown) => { setForm({ ...form, [k]: v }); setStatus(''); };
  return (
    <form className={`${panel} mb-6 p-5`} onSubmit={(e) => {
      e.preventDefault();
      setStatus('Saving…');
      admin.put(`/settings/${id}`, form).then((next) => { setForm(next); setStatus('Saved.'); }).catch((err) => setStatus(err.message));
    }}>
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {Object.entries(form).map(([k, v]) => {
          if (typeof v === 'boolean') return <label key={k} className="flex items-center gap-3 text-sm font-medium"><input type="checkbox" className="size-5 accent-ink" checked={v} onChange={(e) => set(k, e.target.checked)} />{label(k)}</label>;
          if (k.endsWith('image_url') || k === 'logo_url') return <div key={k}><span className="label">{label(k)}</span><ImageField value={String(v)} onChange={(url) => set(k, url)} /></div>;
          const long = ['about_body', 'hero_subtitle', 'seo_description', 'seo_keywords', 'success_message', 'tone', 'footer_note'].includes(k);
          return (
            <label key={k} className={k === 'about_body' ? 'lg:col-span-2' : ''}>
              <span className="label">{label(k)}</span>
              {long ? <textarea className="field" rows={k === 'about_body' ? 6 : 2} value={String(v)} onChange={(e) => set(k, e.target.value)} />
                : <input className="field" type={typeof initial[k] === 'number' ? 'number' : 'text'} value={String(v)} onChange={(e) => set(k, e.target.value)} />}
            </label>
          );
        })}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button className={`${btn} btn-primary`}>Save {title.toLowerCase()}</button>
        <span role="status" className="text-sm font-medium text-muted">{status}</span>
      </div>
    </form>
  );
}
