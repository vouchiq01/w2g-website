'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, X } from 'lucide-react';
import { Logo } from './Logo';
import { Tri } from './ui';

type Item = { label: string; href: string };

const NAV: Item[] = [
  { label: 'Workspaces', href: '/pricing' },
  { label: 'Centres', href: '/locations' },
  { label: 'Offers', href: '/offers' },
  { label: 'Gallery', href: '/gallery' },
  { label: 'Blog', href: '/blog' },
  { label: 'Contact', href: '/contact' },
];

type Props = { logo: string; offer?: { text: string; href: string }; whatsapp: string; workspaces: Item[] };

// The offer strip and the main navigation. On the home page the navigation sits see-through over the photo.
export function Header({ logo, offer, whatsapp, workspaces }: Props) {
  const pathname = usePathname();
  const home = pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [bar, setBar] = useState(true);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 120);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  // Without a "top", an absolute header stays where it falls: straight under the offer strip.
  const position = !home ? 'sticky top-0 border-t bg-navy shadow-md' : scrolled ? 'fixed top-0 bg-navy shadow-lg' : `absolute ${open ? 'bg-navy' : ''}`;

  return (
    <>
      {offer && bar && (
        <div className="relative z-40 flex h-11 items-center justify-center gap-3 bg-navy pl-3 pr-12 text-xs text-white sm:gap-4 sm:pl-12 sm:text-sm">
          <span className="truncate">{offer.text}</span>
          <Link href={offer.href} className="flex shrink-0 items-center gap-2 font-bold" data-track={`Banner: ${offer.text}`}>Book now <Tri className="size-3 text-lite" /></Link>
          <button type="button" onClick={() => setBar(false)} aria-label="Close announcement" className="absolute right-3 grid size-7 place-items-center rounded-full bg-white/15"><X className="size-4" /></button>
        </div>
      )}

      <header className={`inset-x-0 z-40 border-white/10 text-white transition-colors ${position}`}>
        <div className={`mx-auto flex max-w-[1430px] items-center justify-between gap-4 px-4 sm:px-12 ${home && !scrolled ? 'h-24' : 'h-[4.5rem]'}`}>
          <Link href="/" aria-label="Work2Gather home" className="shrink-0"><Logo src={logo} light /></Link>

          <nav aria-label="Main" className="hidden items-center gap-8 text-[15px] font-bold lg:flex">
            {NAV.map((link) => {
              const drop = link.label === 'Workspaces';
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <div key={link.href} className="group relative">
                  <Link href={link.href} aria-current={active ? 'page' : undefined} className={`flex items-center gap-1.5 border-b-2 py-1 transition hover:text-lite ${active ? 'border-lite' : 'border-transparent'}`}>
                    {link.label}{drop && <ChevronDown className="size-4 transition group-hover:rotate-180" aria-hidden />}
                  </Link>
                  {drop && (
                    <div className="invisible absolute -left-4 top-full w-60 pt-3 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                      <div className="rounded-lg bg-white p-2 text-ink shadow-xl">
                        {workspaces.map((w) => <Link key={w.href} href={w.href} className="block rounded-md px-3 py-2.5 hover:bg-soft hover:text-accent">{w.label}</Link>)}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-4 text-lg" data-track="Header: Let's talk">
              Let’s talk
              <span className="grid size-12 place-items-center rounded-full bg-accent transition group-hover:scale-110"><Tri /></span>
            </a>
          </nav>
          <button type="button" className="p-2 lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">{open ? <X /> : <Menu />}</button>
        </div>

        {open && (
          <nav aria-label="Mobile" className="max-h-[calc(100dvh-8rem)] overflow-y-auto border-t border-white/15 px-4 pb-6 pt-2 font-bold lg:hidden">
            {[...NAV, { label: 'About us', href: '/about' }, { label: 'Manage booking', href: '/manage-booking' }].map((l) => <Link key={l.href} href={l.href} className="block py-3 text-lg">{l.label}</Link>)}
            <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
              {workspaces.map((w) => <Link key={w.href} href={w.href} className="rounded-lg bg-white/10 px-3 py-3">{w.label}</Link>)}
            </div>
          </nav>
        )}
      </header>

      {/* Appears once the first screen has been scrolled past, so it never covers the booking card. */}
      {scrolled && (
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" data-track="WhatsApp button"
          className="rise fixed bottom-0 right-12 z-30 hidden items-center gap-8 rounded-t-lg bg-accent px-7 py-4 text-white shadow-xl md:flex">
          <span><b>Talk to us</b> – we will find you a seat.</span><Tri className="size-3.5" />
        </a>
      )}
    </>
  );
}
