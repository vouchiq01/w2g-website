'use client';
import { useState } from 'react';
import { Upload } from 'lucide-react';
import { admin, useAdmin } from '@/lib/admin';
import { State, Title, btn, panel } from '@/components/admin/ui';

export default function Media() {
  const { data, error, reload } = useAdmin<any[]>('/media');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');

  async function run(label: string, work: () => Promise<string>) {
    setBusy(label);
    setMessage('');
    try {
      setMessage(await work());
      await reload();
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy('');
    }
  }

  const upload = (files: FileList | null) => files?.length && run('Uploading…', async () => {
    for (const file of Array.from(files)) {
      const form = new FormData();
      form.append('file', file);
      await admin.post('/media', form);
    }
    return `Uploaded ${files.length} photo(s). Add them to the website from Gallery photos.`;
  });

  return (
    <>
      <Title title="Uploads" sub="JPG, PNG, WebP, GIF or AVIF, up to 8 MB each.">
        <button type="button" className={`${btn} btn-ghost`} disabled={Boolean(busy)} onClick={() => run('Copying…', async () => {
          const r = await admin.post('/media/import-old-site');
          return `Copied ${r.copied} photo(s) from the old website${r.failed ? `, ${r.failed} failed` : ''}.`;
        })}>Copy photos from old website</button>
        <label className={`${btn} btn-primary cursor-pointer`}>
          <Upload className="size-4" aria-hidden />Upload photos
          <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,image/avif" className="sr-only" onChange={(e) => upload(e.target.files)} />
        </label>
      </Title>
      {(busy || message) && <p role="status" className={`${panel} mb-4 p-4 text-sm font-medium`}>{busy || message}</p>}
      <State error={error} loading={!data} />
      {data?.length === 0 && <p className="text-muted">No uploads yet. Starting photos are still loaded from work2gather.in. Copy them here before you switch off the old website.</p>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
        {data?.map((m) => (
          <figure key={m.id} className={`${panel} overflow-hidden`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.url} alt={m.filename} className="aspect-square w-full object-cover" loading="lazy" />
            <figcaption className="flex justify-between gap-2 p-2 text-xs font-medium">
              <button type="button" className="text-accent-dark" onClick={() => navigator.clipboard.writeText(m.url).then(() => setMessage('Address copied.'))}>Copy link</button>
              <button type="button" className="text-rose-600" onClick={() => { if (confirm('Delete this photo? Pages using it will lose the image.')) run('Deleting…', async () => { await admin.del(`/media/${m.id}`); return 'Deleted.'; }); }}>Delete</button>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
