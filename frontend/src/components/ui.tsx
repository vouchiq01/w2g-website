import Link from 'next/link';
import Image from 'next/image';
import { Car, Check, Coffee, Droplet, Lock, Package, Presentation, Printer, ShieldCheck, User, Utensils, Wifi, Zap, ArrowRight, MapPin, Plus } from 'lucide-react';
import type { Brand, Location, Plan } from '@/lib/types';
import { rupees, priceSuffix } from '@/lib/format';

const ICONS = { check: Check, wifi: Wifi, coffee: Coffee, zap: Zap, presentation: Presentation, printer: Printer, lock: Lock, utensils: Utensils, car: Car, package: Package, shield: ShieldCheck, user: User, droplet: Droplet };

export function Tri({ className = 'size-3' }: { className?: string }) {
  return <svg viewBox="0 0 12 14" className={className} aria-hidden><path d="M0 0l12 7-12 7 3-7z" fill="currentColor" /></svg>;
}

/* "Learn more" followed by a blue circle. */
export function More({ href, children, light = false }: { href: string; children: React.ReactNode; light?: boolean }) {
  return (
    <Link href={href} className={`group inline-flex items-center gap-4 font-bold ${light ? 'text-white' : 'text-ink'}`}>
      {children}
      <span className="grid size-12 place-items-center rounded-full bg-accent text-white transition group-hover:scale-110"><Tri /></span>
    </Link>
  );
}

// Headlines are set light, with the closing words in bold.
export function Split({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  const bold = words.length > 3 ? 2 : 1;
  return <><span className="font-light">{words.slice(0, -bold).join(' ')}</span> <span className="font-extrabold">{words.slice(-bold).join(' ')}</span></>;
}

export function Icon({ name, className }: { name: string; className?: string }) {
  const Component = ICONS[name as keyof typeof ICONS] || Check;
  return <Component className={className} aria-hidden />;
}

const optimisable = (src: string) => src.startsWith('/') || /^https:\/\/(work2gather\.in\/wp-content\/uploads\/|[a-z0-9-]+\.supabase\.co\/storage\/)/.test(src);

// Fills its (relatively positioned) parent. Photos from other hosts still work, unoptimised.
export function Photo({ src, alt, sizes = '100vw', priority = false, className = '' }: { src: string; alt: string; sizes?: string; priority?: boolean; className?: string }) {
  if (!src) return <div className={`absolute inset-0 bg-gradient-to-br from-[#3058cc] to-[#152c70] ${className}`} />;
  return (
    <Image src={src} alt={alt} fill sizes={sizes} preload={priority} fetchPriority={priority ? 'high' : undefined}
      unoptimized={!optimisable(src)} className={`object-cover ${className}`} />
  );
}

export function Heading({ eyebrow, title, lead, center = false }: { eyebrow?: string; title: string; lead?: string; center?: boolean }) {
  return (
    <div className={center ? 'text-center [&>p]:mx-auto' : ''}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="h2"><Split text={title} /></h2>
      {lead && <p className="lead">{lead}</p>}
    </div>
  );
}

// W2G's own photos, used behind page headers that have no picture of their own.
const BANNERS = ['reception-wide', 'open-floor', 'meeting-room', 'corridor', 'desk-rows', 'entrance'].map((n) => `/photos/space/${n}.jpg`);
const bannerFor = (key: string) => BANNERS[[...key].reduce((n, c) => n + c.charCodeAt(0), 0) % BANNERS.length];

export function PageHero({ eyebrow, title, lead, image, children }: { eyebrow?: string; title: string; lead?: string; image?: string; children?: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden bg-navy text-white">
      <Photo src={image || bannerFor(title)} alt="" priority sizes="100vw" className="-z-20" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-black/80 via-black/50 to-black/15" />
      <div aria-hidden className="v-arc left-[45%] top-[18%] -z-10 size-[60rem]" />
      <div aria-hidden className="v-arc left-[58%] top-[38%] -z-10 size-[48rem]" />
      <div className="mx-auto flex min-h-[20rem] w-full max-w-[1430px] flex-col justify-end px-4 py-10 sm:min-h-[26rem] sm:px-12 sm:py-16">
        {eyebrow && <p className="rise text-lg font-bold text-lite">{eyebrow}</p>}
        <h1 className="rise mt-3 max-w-3xl text-4xl leading-[1.06] sm:text-6xl"><Split text={title} /></h1>
        {lead && <p style={{ animationDelay: '120ms' }} className="rise mt-4 max-w-2xl text-base text-white/90 sm:text-lg">{lead}</p>}
        {children && <div className="mt-7 flex flex-wrap gap-3 [&_.btn-ghost]:border-white/60 [&_.btn-ghost]:bg-white/10 [&_.btn-ghost]:text-white [&_.btn-ghost:hover]:bg-white/25">{children}</div>}
      </div>
    </section>
  );
}

export function PlanCard({ plan, brand, locationId }: { plan: Plan; brand?: Brand; locationId?: number }) {
  const quote = plan.billing_unit === 'quote';
  const dark = plan.featured;
  const href = quote ? `/contact?interest=${encodeURIComponent(plan.name)}` : `/book?plan=${plan.id}${locationId ? `&location=${locationId}` : ''}`;
  return (
    <article className={`lift flex flex-col rounded-lg p-7 ${dark ? 'bg-navy text-white' : 'bg-soft'}`}>
      <div className="flex min-h-6 items-center justify-between gap-2">
        {brand ? <BrandChip brand={brand} /> : <span className="text-xs font-medium opacity-60">All centres</span>}
        {plan.original_price && plan.original_price > plan.price
          ? <span className="inline-flex items-center gap-1.5 rounded-full bg-deal px-2.5 py-1 text-xs font-extrabold text-ink"><span className="pulse-dot" />{Math.round((1 - plan.price / plan.original_price) * 100)}% OFF</span>
          : dark && <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-bold text-lite">Popular</span>}
      </div>
      <h3 className="mt-5 text-2xl">{plan.name}</h3>
      <p className={`mt-1.5 text-sm ${dark ? 'text-white/65' : 'text-muted'}`}>{plan.description}</p>
      <p className="mt-6 flex flex-wrap items-baseline gap-2">
        {quote ? <span className="font-display text-3xl font-semibold">On request</span> : (
          <>
            <span className={`text-4xl font-extrabold ${plan.original_price && plan.original_price > plan.price ? (dark ? 'text-deal' : 'text-accent') : ''}`}>{rupees(plan.price)}</span>
            {plan.original_price && plan.original_price > plan.price && <s className="opacity-50">{rupees(plan.original_price)}</s>}
            <span className="text-sm opacity-60">{priceSuffix(plan)}</span>
          </>
        )}
      </p>
      <ul className={`mb-8 mt-6 space-y-2.5 border-t pt-6 text-sm ${dark ? 'border-white/15' : 'border-ink/10'}`}>
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-3"><span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${dark ? 'bg-white/15 text-lite' : 'bg-accent text-white'}`}><Check className="size-3" strokeWidth={3} aria-hidden /></span>{feature}</li>
        ))}
      </ul>
      <Link href={href} className={`${plan.original_price && plan.original_price > plan.price ? 'btn-deal' : dark ? 'btn-white' : 'btn-primary'} mt-auto`} data-track={`Plan: ${brand?.name || ''} ${plan.name}`}>
        {quote ? 'Get a quote' : 'Book now'}
      </Link>
    </article>
  );
}

export function BrandChip({ brand }: { brand: Brand }) {
  const platinum = brand.accent === 'platinum';
  return <span className={`inline-block rounded-full px-4 py-1.5 text-xs font-extrabold ${platinum ? 'bg-accent text-white' : 'bg-deal text-ink'}`}>{brand.name}</span>;
}

export function LocationCard({ location, brand }: { location: Location; brand?: Brand }) {
  return (
    <Link href={`/locations/${location.slug}`} className="group block overflow-hidden rounded-lg bg-panel">
      <span className="relative block aspect-[16/10] overflow-hidden">
        <Photo src={location.image_url} alt={`Work2Gather ${location.name}, ${location.area}`} sizes="(max-width: 640px) 100vw, 50vw" className="transition duration-700 group-hover:scale-105" />
        {brand && <span className="absolute left-5 top-5"><BrandChip brand={brand} /></span>}
      </span>
      <span className="block p-6 sm:p-8">
        <span className="flex items-center justify-between gap-3 text-2xl font-extrabold leading-tight">{location.name}<ArrowRight className="size-5 shrink-0 text-accent transition group-hover:translate-x-1" aria-hidden /></span>
        <span className="mt-2 flex items-center gap-1.5 text-muted"><MapPin className="size-4" aria-hidden />{location.area}</span>
      </span>
    </Link>
  );
}

export function Faq({ items }: { items: { id: number; question: string; answer: string }[] }) {
  return (
    <div className="border-t border-hairline">
      {items.map((item) => (
        <details key={item.id} className="group border-b border-hairline">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-lg font-bold">
            {item.question}
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-white transition group-open:rotate-45" aria-hidden><Plus className="size-5" /></span>
          </summary>
          <p className="pb-6 leading-relaxed">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}

// The curved edge into the dark close of a page, with one last invitation to book.
export function CtaBand({ title = 'Make today count.', lead = 'A quiet desk, a strong connection and a fresh coffee are waiting. Reserve now and pay when you arrive.', image = '/photos/space/hallway.jpg' }: { title?: string; lead?: string; image?: string }) {
  return (
    <section className="bg-[#0f0f0f] text-white">
      <svg viewBox="0 0 1440 160" preserveAspectRatio="none" className="block h-12 w-full bg-white sm:h-40" aria-hidden>
        <path d="M0 110C420 190 1020 120 1440 0V160H0Z" fill="#5c5c5c" />
        <path d="M0 140C420 200 1020 140 1440 40V160H0Z" fill="#0f0f0f" />
      </svg>
      <div className="wrap grid items-center gap-10 pb-4 pt-4 sm:pb-20 sm:pt-6 md:grid-cols-2">
        <div className="relative hidden aspect-[16/10] overflow-hidden rounded-lg md:block"><Photo src={image} alt="" sizes="(max-width: 768px) 100vw, 600px" /></div>
        <div>
          <h2 className="text-3xl leading-tight sm:text-5xl"><Split text={title} /></h2>
          <p className="mt-3 max-w-md text-base sm:mt-5 sm:text-lg leading-relaxed text-white/85">{lead}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-10 gap-y-4 sm:mt-8">
            <span data-track="CTA: Book a seat"><More href="/book" light>Book a seat</More></span>
            <Link href="/contact" className="font-bold underline underline-offset-8" data-track="CTA: Schedule a visit">Schedule a visit</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
