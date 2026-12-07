'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ChevronDown } from 'lucide-react';
import { Logo } from './Logo';

type Item = { label: string; href: string };

export function Header({ logo, solutions, brands }: { logo: string; solutions: Item[]; brands: Item[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);

  const links: (Item & { children?: Item[] })[] = [
    { label: 'Workspaces', href: '/pricing', children: [...brands, ...solutions] },
    { label: 'Pricing', href: '/pricing' },
    { label: 'Centres', href: '/locations' },
    { label: 'Offers', href: '/offers' },
    { label: 'Gallery', href: '/gallery' },
    { label: 'Blog', href: '/blog' },
    { label: 'Contact', href: '/contact' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-ink/8 bg-cream/90 backdrop-blur">
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="Work2Gather home"><Logo src={logo} /></Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {links.map((link) => (
            <div key={link.label} className="group relative">
              <Link href={link.href} className={`flex items-center gap-1 rounded-full px-3 py-2 text-sm font-semibold hover:bg-ink/5 ${pathname === link.href && !link.children ? 'text-coral' : ''}`}>
                {link.label}{link.children && <ChevronDown className="size-3.5" aria-hidden />}
              </Link>
              {link.children && (
                <div className="invisible absolute left-0 top-full w-56 pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <div className="card p-2">
                    {link.children.map((child) => (
                      <Link key={child.href} href={child.href} className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-sand">{child.label}</Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/book" className="btn-primary !px-5 !py-2.5" data-track="Header: Book now">Book now</Link>
          <button type="button" className="rounded-full p-2 lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-ink/8 bg-cream px-4 pb-6 lg:hidden" aria-label="Mobile">
          {[...links.slice(1), { label: 'About', href: '/about' }, { label: 'Manage booking', href: '/manage-booking' }].map((link) => (
            <Link key={link.href} href={link.href} className="block border-b border-ink/8 py-3 font-semibold">{link.label}</Link>
          ))}
          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-muted">Workspaces</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {[...brands, ...solutions].map((child) => (
              <Link key={child.href} href={child.href} className="rounded-xl bg-white px-3 py-2.5 text-sm font-semibold">{child.label}</Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
