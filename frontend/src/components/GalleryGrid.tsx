'use client';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Photo as PhotoType } from '@/lib/types';
import { Photo } from './ui';

export function GalleryGrid({ photos }: { photos: PhotoType[] }) {
  const categories = ['all', ...new Set(photos.map((p) => p.category))];
  const [category, setCategory] = useState('all');
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const shown = category === 'all' ? photos : photos.filter((p) => p.category === category);
  const current = index === null ? null : shown[index];
  const step = (n: number) => setIndex((i) => (i === null ? i : (i + n + shown.length) % shown.length));

  useEffect(() => {
    if (index !== null) dialog.current?.showModal();
    else dialog.current?.close();
  }, [index]);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <button key={c} type="button" onClick={() => setCategory(c)} className={`rounded-full px-5 py-2.5 text-sm font-bold capitalize transition ${c === category ? 'bg-navy text-white' : 'bg-panel hover:bg-hairline'}`}>{c}</button>
        ))}
      </div>
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">
        {shown.map((p, i) => (
          <button key={p.id} type="button" onClick={() => setIndex(i)} className="group relative aspect-[4/3] overflow-hidden rounded-lg" aria-label={`View photo: ${p.caption || 'workspace'}`}>
            <Photo src={p.image_url} alt={p.caption || 'Work2Gather workspace'} sizes="(max-width: 768px) 50vw, 33vw" className="transition duration-500 group-hover:scale-105" />
            {p.caption && <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 p-3 text-left text-sm font-medium text-white">{p.caption}</span>}
          </button>
        ))}
      </div>
      <dialog ref={dialog} onClose={() => setIndex(null)} onKeyDown={(e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); }}
        className="m-auto w-[min(1100px,94vw)] bg-transparent text-white backdrop:bg-black/90">
        {current && (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={current.image_url} alt={current.caption} className="mx-auto max-h-[75dvh] rounded-xl" />
            <figcaption className="mt-4 flex items-center justify-center gap-4">
              <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className="rounded-full bg-white/15 p-2"><ChevronLeft /></button>
              <span className="text-sm">{current.caption}</span>
              <button type="button" onClick={() => step(1)} aria-label="Next photo" className="rounded-full bg-white/15 p-2"><ChevronRight /></button>
              <button type="button" onClick={() => setIndex(null)} aria-label="Close" className="rounded-full bg-accent p-2"><X /></button>
            </figcaption>
          </figure>
        )}
      </dialog>
    </>
  );
}
