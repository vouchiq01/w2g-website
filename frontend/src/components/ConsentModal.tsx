'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { api, getConsent, setConsent } from '@/lib/client';
import { rupees, todayIST } from '@/lib/format';

type Legal = { title: string; href: string };

// First-visit notice: promotes the day pass and asks the visitor to accept or decline our terms.
export function ConsentModal({ image, price, originalPrice, legal }: { image: string; price?: number; originalPrice?: number; legal: Legal[] }) {
  const [open, setOpen] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const onLegalPage = legal.some((l) => l.href === pathname);

  // Ask on the first visit, but never cover the policy pages the visitor is trying to read.
  useEffect(() => {
    if (getConsent() || onLegalPage) return;
    const timer = setTimeout(() => setOpen(true), 700);
    return () => clearTimeout(timer);
  }, [onLegalPage]);

  // "Privacy settings" in the footer opens it again.
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener('w2g:consent-open', show);
    return () => window.removeEventListener('w2g:consent-open', show);
  }, []);

  useEffect(() => {
    if (!open) return;
    api<{ centres: { left: number }[] }>(`/api/availability/day-pass?date=${todayIST()}`)
      .then((d) => setLeft(d.centres.reduce((n, c) => n + c.left, 0)))
      .catch(() => {});
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    primary.current?.focus();
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  const decide = useCallback((value: 'accepted' | 'declined', bookNow = false) => {
    setConsent(value);
    setOpen(false);
    if (!bookNow) return;
    if (pathname === '/') document.getElementById('book')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    else router.push('/#book');
  }, [pathname, router]);

  // Keep keyboard focus inside the dialog.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !box.current) return;
    const items = Array.from(box.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'));
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  if (!open) return null;
  const saving = price && originalPrice && originalPrice > price ? Math.round((1 - price / originalPrice) * 100) : 0;

  return (
    <div className="fixed inset-0 z-[70] grid place-items-end bg-black/70 p-0 backdrop-blur-sm sm:place-items-center sm:p-6" onKeyDown={onKeyDown}>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="consent-title" aria-describedby="consent-text"
        className="pop grid max-h-[100dvh] w-full max-w-3xl overflow-y-auto bg-white shadow-2xl max-sm:rounded-t-xl sm:max-h-[92dvh] sm:grid-cols-[0.9fr_1.1fr] sm:rounded-xl">
        <div className="relative isolate flex min-h-44 flex-col justify-end overflow-hidden bg-navy p-6 text-white sm:min-h-[30rem]">
          {image && <Image src={image} alt="" fill sizes="(max-width: 640px) 100vw, 400px" unoptimized className="-z-20 object-cover" />}
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/45 to-black/10" />
          <p className="deal-chip inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide"><span className="pulse-dot" />Limited offer</p>
          <p className="mt-3 font-display text-lg">Day pass</p>
          <p className="flex items-baseline gap-2.5 text-5xl font-extrabold text-deal">
            {price ? rupees(price) : '₹99'}
            {originalPrice && price && originalPrice > price ? <s className="text-lg font-normal text-white/60">{rupees(originalPrice)}</s> : null}
          </p>
          <p className="mt-1 text-sm text-white/85">
            {saving ? `Save ${saving}% · ` : ''}{left !== null ? (left > 0 ? `${left} seats left today` : 'Book for tomorrow') : 'Reserve your seat today'}
          </p>
        </div>

        <div className="flex flex-col p-6 sm:p-8">
          <h2 id="consent-title" className="text-2xl font-extrabold leading-tight sm:text-3xl">Book your day pass now</h2>
          <p id="consent-text" className="mt-3 text-sm leading-relaxed text-muted">
            A desk, Wi-Fi, power backup and beverages for the whole day. Reserve online and pay at the centre.
          </p>

          <div className="mt-5 rounded-lg bg-soft p-4 text-xs leading-relaxed text-muted">
            <p className="font-semibold text-ink">Before you continue</p>
            <p className="mt-1.5">
              By pressing <b>Accept</b> you agree to our policies below, and allow us to record anonymous page visits to improve the site. If you press <b>Decline</b>, we record nothing and you can still browse and book.
            </p>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
              {legal.map((l) => (
                <li key={l.href}><Link href={l.href} target="_blank" className="font-medium text-ink underline underline-offset-2 hover:text-accent-dark">{l.title}</Link></li>
              ))}
            </ul>
          </div>

          <div className="mt-6 grid gap-2.5">
            <button ref={primary} type="button" className="btn-deal !py-3.5" onClick={() => decide('accepted', true)}>Accept &amp; book a day pass</button>
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" className="btn-primary" onClick={() => decide('accepted')}>Accept</button>
              <button type="button" className="btn-ghost" onClick={() => decide('declined')}>Decline</button>
            </div>
          </div>
          <p className="mt-4 text-center text-[11px] text-muted">You can change this any time from “Privacy settings” at the bottom of the page.</p>
        </div>
      </div>
    </div>
  );
}
