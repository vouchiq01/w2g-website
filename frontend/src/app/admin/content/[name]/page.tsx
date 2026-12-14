'use client';
import { use, useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { admin, useAdmin } from '@/lib/admin';
import { niceDate } from '@/lib/format';
import { Badge, ImageField, Modal, State, Title, btn, panel } from '@/components/admin/ui';

type Field = { name: string; label: string; type: string; options?: [string, string][]; ref?: string; help?: string; required?: boolean; default?: unknown };
type Resource = { label: string; singular: string; title: string; columns: string[]; fields: Field[] };
type Refs = Record<string, { id: number; name: string }[]>;

export default function ContentPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = use(params);
  return <Content key={name} name={name} />;
}

function Content({ name }: { name: string }) {
  const schema = useAdmin<Record<string, Resource>>('/schema');
  const rows = useAdmin<any[]>(`/content/${name}`);
  const brands = useAdmin('/content/brands').data || [];
  const locations = useAdmin('/content/locations').data || [];
  const refs: Refs = { brands, locations };
  const [editing, setEditing] = useState<any>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [writing, setWriting] = useState(false);
  const def = schema.data?.[name];

  if (!def) return <State error={schema.error || (schema.data ? 'Unknown section.' : '')} loading={!schema.data} />;

  async function generate() {
    setWriting(true);
    setError('');
    setMessage('');
    try {
      const post = await admin.post('/blog/generate');
      setMessage(`Wrote “${post.title}” (${post.status}).`);
      await rows.reload();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setWriting(false);
    }
  }

  async function remove(row: any) {
    if (!confirm(`Delete this ${def!.singular} permanently?`)) return;
    try {
      await admin.del(`/content/${name}/${row.id}`);
      await rows.reload();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const display = (row: any, column: string) => {
    const field = def.fields.find((f) => f.name === column);
    const value = row[column];
    if (field?.type === 'image') {
      // eslint-disable-next-line @next/next/no-img-element
      return value ? <img src={value} alt="" className="h-12 w-16 rounded-lg object-cover" /> : '—';
    }
    if (field?.type === 'boolean') return value ? 'Yes' : <span className="text-muted">No</span>;
    if (field?.type === 'ref') return refs[field.ref!]?.find((r) => r.id === value)?.name || 'All';
    if (column === 'status') return <Badge value={value} />;
    if (column.endsWith('_at') || field?.type === 'date') return value ? niceDate(value) : '—';
    if (field?.type === 'select') return field.options?.find(([v]) => v === value)?.[1] ?? value;
    return String(value ?? '—') || '—';
  };

  return (
    <>
      <Title title={def.label} sub={name === 'posts' ? 'New articles are written automatically on your schedule (Site settings → Auto blog).' : undefined}>
        {name === 'posts' && <button type="button" className={`${btn} btn-dark`} disabled={writing} onClick={generate}><Sparkles className="size-4" aria-hidden />{writing ? 'Writing… (about a minute)' : 'Write with AI now'}</button>}
        <button type="button" className={`${btn} btn-primary`} onClick={() => setEditing({})}><Plus className="size-4" aria-hidden />Add {def.singular}</button>
      </Title>
      <State error={error || rows.error} loading={!rows.data} />
      {message && <p role="status" className="mb-4 rounded-xl bg-emerald-50 p-4 text-sm font-medium text-emerald-800">{message}</p>}

      {rows.data && (
        <div className={`${panel} overflow-x-auto`}>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink/10 text-xs uppercase tracking-wider text-muted">
              <tr>
                {def.columns.map((c) => <th key={c} className="px-3 py-3">{def.fields.find((f) => f.name === c)?.label || c.replace('_', ' ')}</th>)}
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {rows.data.length === 0 && <tr><td colSpan={def.columns.length + 1} className="p-6 text-center text-muted">Nothing here yet.</td></tr>}
              {rows.data.map((row) => (
                <tr key={row.id}>
                  {def.columns.map((c) => <td key={c} className="max-w-80 truncate px-3 py-2.5">{display(row, c)}</td>)}
                  <td className="whitespace-nowrap px-3 py-2.5 text-right">
                    <button type="button" className="font-medium text-accent-dark" onClick={() => setEditing(row)}>Edit</button>
                    <button type="button" className="ml-4 font-medium text-rose-600" onClick={() => remove(row)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && <Editor name={name} def={def} row={editing} refs={refs} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); rows.reload(); }} />}
    </>
  );
}

function Editor({ name, def, row, refs, onClose, onSaved }: { name: string; def: Resource; row: any; refs: Refs; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<Record<string, any>>(() =>
    Object.fromEntries(def.fields.map((f) => {
      const value = row.id ? row[f.name] : f.default;
      if (f.type === 'list') return [f.name, (value || []).join('\n')];
      if (f.type === 'boolean') return [f.name, Boolean(value)];
      return [f.name, value ?? ''];
    })),
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key: string, value: unknown) => setForm((f) => ({ ...f, [key]: value }));

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (row.id) await admin.put(`/content/${name}/${row.id}`, form);
      else await admin.post(`/content/${name}`, form);
      onSaved();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal title={`${row.id ? 'Edit' : 'Add'} ${def.singular}`} onClose={onClose} wide={def.fields.some((f) => f.type === 'markdown')}>
      <form onSubmit={save} className="space-y-4">
        {def.fields.map((f) => {
          const value = form[f.name];
          if (f.type === 'boolean') {
            return <label key={f.name} className="flex items-center gap-3 text-sm font-medium"><input type="checkbox" className="size-5 accent-ink" checked={value} onChange={(e) => set(f.name, e.target.checked)} />{f.label}</label>;
          }
          const common = { className: 'field', value, required: f.required, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set(f.name, e.target.value) };
          return (
            <div key={f.name}>
              {f.type === 'image' ? <><span className="label">{f.label}</span><ImageField value={value} onChange={(url) => set(f.name, url)} /></> : (
                <label className="block">
                  <span className="label">{f.label}{f.required ? ' *' : ''}</span>
                  {f.type === 'textarea' || f.type === 'list' ? <textarea rows={f.type === 'list' ? 5 : 3} {...common} />
                    : f.type === 'markdown' ? <textarea rows={18} {...common} className="field font-mono !text-[13px]" />
                    : f.type === 'select' ? <select {...common}>{!f.options!.some(([v]) => v === '') && <option value="">Choose…</option>}{f.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                    : f.type === 'ref' ? <select {...common}><option value="">{f.required ? 'Choose…' : 'All / none'}</option>{refs[f.ref!]?.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
                    : <input type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'} step="any" min={f.type === 'number' ? 0 : undefined} {...common} />}
                </label>
              )}
              {f.help && <p className="mt-1 text-xs text-muted">{f.help}</p>}
            </div>
          );
        })}
        <State error={error} />
        <div className="sticky -bottom-6 -mx-6 flex gap-2 border-t border-ink/10 bg-paper px-6 py-4">
          <button className={`${btn} btn-primary`} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
          <button type="button" className={`${btn} btn-ghost`} onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Modal>
  );
}
