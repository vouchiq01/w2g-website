'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ChevronDown, ArrowUpRight } from 'lucide-react';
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
    <header className="sticky top-0 z-40 px-3 pt-3">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 rounded-full border border-white/80 bg-white/70 pl-4 pr-2 shadow-[0_10px_40px_-18px_rgba(15,23,42,0.3)] backdrop-blur-2xl">
        <Link href="/" aria-label="Work2Gather home"><Logo src={logo} /></Link>

        <nav className="hidden items-center lg:flex" aria-label="Main">
          {links.map((link) => (
            <div key={link.label} className="group relative">
              <Link href={link.href} className={`flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium transition ${link.label === 'Offers' ? 'deal-chip font-semibold shadow-sm shadow-orange-400/40 hover:brightness-105' : `hover:bg-white ${pathname === link.href && !link.children ? 'bg-white shadow-sm' : 'text-ink/70 hover:text-ink'}`}`}>
                {link.label}{link.children && <ChevronDown className="size-3.5 transition group-hover:rotate-180" aria-hidden />}
              </Link>
              {link.children && (
                <div className="invisible absolute left-0 top-full w-64 translate-y-1 pt-3 opacity-0 transition group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                  <div className="card !bg-white/85 p-2 !backdrop-blur-2xl">
                    {link.children.map((child) => (
                      <Link key={child.href} href={child.href} className="group/item flex items-center justify-between rounded-2xl px-3 py-2.5 text-sm font-medium hover:bg-white">
                        {child.label}<ArrowUpRight className="size-4 opacity-0 transition group-hover/item:opacity-60" aria-hidden />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <Link href="/book" className="btn-primary !py-2.5 whitespace-nowrap max-sm:!hidden" data-track="Header: Book now">Book now</Link>
          <button type="button" className="rounded-full p-3 lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="card mx-auto mt-2 max-h-[calc(100dvh-6rem)] max-w-7xl overflow-y-auto !bg-white/90 p-5 !backdrop-blur-2xl lg:hidden" aria-label="Mobile">
          {[...links.slice(1), { label: 'About', href: '/about' }, { label: 'Manage booking', href: '/manage-booking' }].map((link) => (
            <Link key={link.href} href={link.href} className="block border-b border-line py-3 font-display text-xl font-semibold">{link.label}</Link>
          ))}
          <div className="mt-4 grid grid-cols-2 gap-2">
            {[...brands, ...solutions].map((child) => (
              <Link key={child.href} href={child.href} className="rounded-2xl bg-white px-3 py-3 text-sm font-medium shadow-sm">{child.label}</Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
