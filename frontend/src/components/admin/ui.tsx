'use client';
import { useEffect, useRef, useState } from 'react';
import { X, Upload, Images } from 'lucide-react';
import { admin } from '@/lib/admin';

export function Title({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function State({ error, loading }: { error?: string; loading?: boolean }) {
  if (error) return <p role="alert" className="mb-4 rounded-xl bg-accent/40 p-4 text-sm font-medium text-rose-700">{error}</p>;
  if (loading) return <p className="p-4 text-sm text-muted">Loading…</p>;
  return null;
}

export const btn = 'btn !px-4 !py-2 !text-[13px]';
export const panel = 'rounded-xl border border-ink/8 bg-white';

export function Badge({ value }: { value: string }) {
  const tone: Record<string, string> = {
    confirmed: 'bg-emerald-100 text-emerald-800', paid: 'bg-emerald-100 text-emerald-800', published: 'bg-emerald-100 text-emerald-800', converted: 'bg-emerald-100 text-emerald-800',
    pending: 'bg-amber-100 text-amber-800', new: 'bg-amber-100 text-amber-800', draft: 'bg-amber-100 text-amber-800',
    cancelled: 'bg-rose-100 text-rose-800', no_show: 'bg-rose-100 text-rose-800',
  };
  return <span className={`inline-block whitespace-nowrap rounded-xl px-2.5 py-0.5 text-xs font-medium capitalize ${tone[value] || 'bg-mist text-ink'}`}>{value.replace('_', ' ')}</span>;
}

export function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={(e) => { if (e.target === ref.current) onClose(); }}
      className={`m-auto max-h-[92dvh] w-[min(${wide ? '900px' : '640px'},96vw)] rounded-xl bg-paper p-0 backdrop:bg-ink/60`}
      style={{ width: `min(${wide ? 900 : 640}px, 96vw)` }}>
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-ink/10 bg-paper px-6 py-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1.5 hover:bg-ink/5"><X className="size-5" /></button>
      </div>
      <div className="p-6">{children}</div>
    </dialog>
  );
}

// Upload a new photo, reuse an uploaded one, or paste a web address.
export function ImageField({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [library, setLibrary] = useState<{ id: number; url: string }[] | null>(null);

  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      onChange((await admin.post('/media', form)).url);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex gap-3">
        <div className="size-20 shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-mist">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {value && <img src={value} alt="" className="size-full object-cover" />}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <input className="field !py-2" placeholder="Upload, or paste an image address" value={value} onChange={(e) => onChange(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <label className={`${btn} btn-dark cursor-pointer`}>
              <Upload className="size-4" aria-hidden />{busy ? 'Uploading…' : 'Upload'}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" className="sr-only" disabled={busy} onChange={(e) => upload(e.target.files?.[0])} />
            </label>
            <button type="button" className={`${btn} btn-ghost`} onClick={async () => setLibrary(library ? null : await admin.get('/media'))}><Images className="size-4" aria-hidden />Library</button>
            {value && <button type="button" className={`${btn} btn-ghost`} onClick={() => onChange('')}>Remove</button>}
          </div>
        </div>
      </div>
      {error && <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>}
      {library && (
        <div className="mt-3 grid max-h-48 grid-cols-5 gap-2 overflow-y-auto">
          {library.length === 0 && <p className="col-span-5 text-sm text-muted">Nothing uploaded yet.</p>}
          {library.map((m) => (
            <button key={m.id} type="button" onClick={() => { onChange(m.url); setLibrary(null); }} className="aspect-square overflow-hidden rounded-lg" aria-label="Use this photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.url} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
