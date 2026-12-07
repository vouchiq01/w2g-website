import Link from 'next/link';
import { Phone, CalendarCheck, MessageCircle } from 'lucide-react';
import { getSite } from '@/lib/api';
import { telHref, waHref } from '@/lib/format';
import { Header } from '@/components/Header';
import { Logo } from '@/components/Logo';
import { Tracker } from '@/components/Tracker';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { site, offers, brands, pages, locations } = await getSite();
  const banner = offers.find((o) => o.show_banner);
  const solutions = pages.filter((p) => p.type === 'solution').map((p) => ({ label: p.title, href: `/solutions/${p.slug}` }));
  const social = (['instagram', 'facebook', 'linkedin', 'youtube'] as const).filter((k) => site[k]);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      {banner && (
        <Link href={banner.kind === 'day_pass' ? '/solutions/day-pass' : '/offers'} className="block bg-ink px-4 py-2.5 text-center text-sm text-white" data-track={`Banner: ${banner.title}`}>
          {banner.badge && <span className="mr-2 rounded-full bg-coral px-2 py-0.5 text-[11px] font-bold uppercase">{banner.badge}</span>}
          <span className="font-bold">{banner.title}</span>
          <span className="ml-2 underline underline-offset-4">Book now</span>
        </Link>
      )}
      <Header logo={site.logo_url} solutions={solutions} brands={brands.map((b) => ({ label: b.name, href: `/brands/${b.slug}` }))} />
      <main id="main">{children}</main>

      <footer className="bg-ink pb-24 text-white/70 md:pb-0">
        <div className="wrap grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo src={site.logo_url} light />
            <p className="mt-4 text-sm">{site.tagline}</p>
            <p className="mt-2 text-sm">{site.hours_label}</p>
            <p className="mt-4 space-x-4 text-sm font-semibold capitalize">
              {social.map((k) => <a key={k} href={site[k]} target="_blank" rel="noopener noreferrer" className="hover:text-white">{k}</a>)}
            </p>
          </div>
          <div>
            <p className="font-bold text-white">Workspaces</p>
            <ul className="mt-4 space-y-2 text-sm">
              {solutions.map((s) => <li key={s.href}><Link href={s.href} className="hover:text-white">{s.label}</Link></li>)}
              {brands.map((b) => <li key={b.slug}><Link href={`/brands/${b.slug}`} className="hover:text-white">{b.name}</Link></li>)}
            </ul>
          </div>
          <div>
            <p className="font-bold text-white">Centres</p>
            <ul className="mt-4 space-y-3 text-sm">
              {locations.map((l) => <li key={l.slug}><Link href={`/locations/${l.slug}`} className="hover:text-white">{l.name}<span className="block text-white/45">{l.area}</span></Link></li>)}
            </ul>
          </div>
          <div>
            <p className="font-bold text-white">Talk to us</p>
            <ul className="mt-4 space-y-2 text-sm">
              {[site.phone, site.phone_alt].filter(Boolean).map((p) => <li key={p}><a href={telHref(p)} className="hover:text-white">{p}</a></li>)}
              <li><a href={`mailto:${site.email}`} className="hover:text-white">{site.email}</a></li>
              <li><Link href="/about" className="hover:text-white">About us</Link></li>
              <li><Link href="/manage-booking" className="hover:text-white">Manage booking</Link></li>
              {pages.filter((p) => p.type === 'legal').map((p) => <li key={p.slug}><Link href={`/${p.slug}`} className="hover:text-white">{p.title}</Link></li>)}
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="wrap flex flex-col gap-2 py-6 text-xs sm:flex-row sm:justify-between">
            <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
            <p>{site.footer_note}</p>
          </div>
        </div>
      </footer>

      <a href={waHref(site.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" data-track="WhatsApp button"
        className="fixed bottom-6 right-6 z-30 hidden size-14 items-center justify-center rounded-full bg-[#1fa855] text-white shadow-xl md:flex">
        <MessageCircle aria-hidden />
      </a>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-ink/10 bg-white text-xs font-bold md:hidden" aria-label="Quick actions">
        <a href={telHref(site.phone)} className="flex flex-col items-center gap-1 py-3" data-track="Mobile bar: Call"><Phone className="size-5" aria-hidden />Call</a>
        <a href={waHref(site.whatsapp)} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-1 py-3" data-track="Mobile bar: WhatsApp"><MessageCircle className="size-5" aria-hidden />WhatsApp</a>
        <Link href="/book" className="flex flex-col items-center gap-1 bg-coral py-3 text-white" data-track="Mobile bar: Book"><CalendarCheck className="size-5" aria-hidden />Book</Link>
      </nav>
      <Tracker />
    </>
  );
}
