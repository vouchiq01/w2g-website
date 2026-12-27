import Link from 'next/link';
import { Phone, CalendarCheck, MessageCircle } from 'lucide-react';
import { getSite } from '@/lib/api';
import { telHref, waHref } from '@/lib/format';
import { Header } from '@/components/Header';
import { Logo } from '@/components/Logo';
import { Tri } from '@/components/ui';
import { Tracker } from '@/components/Tracker';
import { ScrollFx } from '@/components/ScrollFx';
import { ConsentModal } from '@/components/ConsentModal';
import { PrivacySettings } from '@/components/PrivacySettings';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { site, offers, brands, pages, locations, plans } = await getSite();
  const banner = offers.find((o) => o.show_banner);
  const solutions = pages.filter((p) => p.type === 'solution').map((p) => ({ label: p.title, href: `/solutions/${p.slug}` }));
  const legalPages = pages.filter((p) => p.type === 'legal').map((p) => ({ title: p.title, href: `/${p.slug}` }));
  const dayPass = plans.find((p) => p.kind === 'day_pass');
  const workspaces = [...brands.map((b) => ({ label: b.name, href: `/brands/${b.slug}` })), ...solutions];
  const social = (['instagram', 'facebook', 'linkedin', 'youtube'] as const).filter((k) => site[k]);

  return (
    <div className="site">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      <Header
        logo={site.logo_url}
        whatsapp={waHref(site.whatsapp)}
        workspaces={workspaces}
        offer={banner ? { text: `${banner.badge ? `${banner.badge}: ` : ''}${banner.title}`, href: banner.kind === 'day_pass' ? '/#book' : '/offers' } : undefined}
      />
      <main id="main">{children}</main>

      <footer className="bg-[#0f0f0f] pb-24 text-white md:pb-20">
        <div className="mx-auto grid max-w-[1430px] grid-cols-2 gap-x-4 gap-y-6 px-4 pt-8 text-sm sm:gap-10 sm:px-12 sm:pt-16 sm:text-base lg:grid-cols-[1.4fr_1fr_1fr_auto]">
          <div className="col-span-2 sm:col-span-1">
            <Logo src={site.logo_url} light />
            <p className="mt-3 max-w-xs text-white/75 sm:mt-5">{site.tagline}</p>
            <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2 font-bold capitalize sm:mt-5">
              {social.map((k) => <a key={k} href={site[k]} target="_blank" rel="noopener noreferrer" className="hover:text-lite">{k}</a>)}
            </p>
          </div>
          <div>
            <p className="font-bold sm:text-lg">Workspaces</p>
            <ul className="mt-2 space-y-1.5 text-white/75 sm:mt-4 sm:space-y-2.5">
              {workspaces.map((w) => <li key={w.href}><Link href={w.href} className="hover:text-white">{w.label}</Link></li>)}
              <li><Link href="/pricing" className="hover:text-white">Pricing</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-bold sm:text-lg">Visit</p>
            <ul className="mt-2 space-y-1.5 text-white/75 sm:mt-4 sm:space-y-3">
              {locations.map((l) => <li key={l.slug}><Link href={`/locations/${l.slug}`} className="hover:text-white">{l.name}<span className="hidden text-sm text-white/45 sm:block">{l.area}</span></Link></li>)}
              <li><Link href="/about" className="hover:text-white">About us</Link></li>
              <li><Link href="/manage-booking" className="hover:text-white">Manage booking</Link></li>
            </ul>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <a href={waHref(site.whatsapp)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-6 rounded-full bg-accent px-6 py-2 font-bold sm:gap-12 sm:px-10 sm:py-3 sm:text-lg">Let’s talk <Tri /></a>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-white/85 sm:mt-5 sm:block sm:space-y-1.5">
              <li>{site.hours_label}</li>
              {[site.phone, site.phone_alt].filter(Boolean).map((p) => <li key={p}><a href={telHref(p)} className="hover:text-white">{p}</a></li>)}
              <li><a href={`mailto:${site.email}`} className="hover:text-white">{site.email}</a></li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-6 max-w-[1430px] px-4 text-xs text-white/65 sm:mt-14 sm:px-12">
          <div className="border-t border-white/15 pt-4 sm:pt-6">
            <ul className="flex flex-wrap gap-x-3 gap-y-1.5 sm:gap-x-5 sm:gap-y-2">
              {legalPages.map((l) => <li key={l.href}><Link href={l.href} className="hover:text-white">{l.title}</Link></li>)}
              <li><PrivacySettings className="underline underline-offset-2 hover:text-white" /></li>
            </ul>
            <div className="mt-3 flex flex-col gap-1 sm:mt-4 sm:flex-row sm:justify-between sm:gap-2">
              <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
              <p>{site.footer_note}</p>
            </div>
          </div>
        </div>
      </footer>

      <nav className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-3 gap-1 rounded-full border border-white/20 bg-navy p-1.5 text-sm font-bold text-white shadow-2xl md:hidden" aria-label="Quick actions">
        <a href={telHref(site.phone)} className="flex items-center justify-center gap-2 rounded-full py-3" data-track="Mobile bar: Call"><Phone className="size-4" aria-hidden />Call</a>
        <a href={waHref(site.whatsapp)} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-full py-3" data-track="Mobile bar: WhatsApp"><MessageCircle className="size-4" aria-hidden />Chat</a>
        <Link href="/book" className="btn-deal !px-0 !py-3" data-track="Mobile bar: Book"><CalendarCheck className="size-4" aria-hidden />Book</Link>
      </nav>
      <Tracker />
      <ScrollFx />
      <ConsentModal image={site.hero_image_url} price={dayPass?.price} originalPrice={dayPass?.original_price ?? undefined} legal={legalPages} />
    </div>
  );
}
