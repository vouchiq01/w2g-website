import Link from 'next/link';
import Image from 'next/image';
import { Car, Check, Coffee, Droplet, Lock, Package, Presentation, Printer, ShieldCheck, User, Utensils, Wifi, Zap, ArrowRight, MapPin } from 'lucide-react';
import type { Brand, Location, Plan } from '@/lib/types';
import { rupees, priceSuffix } from '@/lib/format';

const ICONS = { check: Check, wifi: Wifi, coffee: Coffee, zap: Zap, presentation: Presentation, printer: Printer, lock: Lock, utensils: Utensils, car: Car, package: Package, shield: ShieldCheck, user: User, droplet: Droplet };

export function Icon({ name, className }: { name: string; className?: string }) {
  const Component = ICONS[name as keyof typeof ICONS] || Check;
  return <Component className={className} aria-hidden />;
}

const optimisable = (src: string) => /^https:\/\/(work2gather\.in\/wp-content\/uploads\/|[a-z0-9-]+\.supabase\.co\/storage\/)/.test(src);

// Fills its (relatively positioned) parent. Photos from other hosts still work, unoptimised.
export function Photo({ src, alt, sizes = '100vw', priority = false, className = '' }: { src: string; alt: string; sizes?: string; priority?: boolean; className?: string }) {
  if (!src) return <div className={`absolute inset-0 bg-gradient-to-br from-slate-700 to-slate-900 ${className}`} />;
  return (
    <Image src={src} alt={alt} fill sizes={sizes} preload={priority} fetchPriority={priority ? 'high' : undefined}
      unoptimized={!optimisable(src)} className={`object-cover ${className}`} />
  );
}

export function Heading({ eyebrow, title, lead, center = false }: { eyebrow?: string; title: string; lead?: string; center?: boolean }) {
  return (
    <div className={center ? 'text-center [&>p]:mx-auto' : ''}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="h2">{title}</h2>
      {lead && <p className="lead">{lead}</p>}
    </div>
  );
}

export function PageHero({ eyebrow, title, lead, image, children }: { eyebrow?: string; title: string; lead?: string; image?: string; children?: React.ReactNode }) {
  return (
    <section className="px-3 pt-3">
      <div className="relative isolate mx-auto max-w-[96rem] overflow-hidden rounded-[2rem] bg-slate-900 text-white">
        {image ? <Photo src={image} alt="" priority sizes="100vw" className="-z-20" /> : <div aria-hidden className="absolute inset-0 -z-20 bg-gradient-to-br from-slate-900 via-slate-900 to-teal-900"><div className="float absolute -right-10 -top-10 size-72 rounded-full bg-teal-400/25 blur-3xl" /></div>}
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-slate-950/10" />
        <div className="wrap flex min-h-[20rem] flex-col justify-end py-10 sm:min-h-[26rem] sm:py-14">
          {eyebrow && <p className="eyebrow !border-white/25 !bg-white/15 !text-white self-start">{eyebrow}</p>}
          <h1 className="rise mt-4 max-w-3xl text-4xl font-semibold leading-[1.06] sm:text-6xl">{title}</h1>
          {lead && <p style={{ animationDelay: '120ms' }} className="rise mt-4 max-w-2xl text-base text-white/80 sm:text-lg">{lead}</p>}
          {children && <div className="mt-7 flex flex-wrap gap-3 [&_.btn-primary]:bg-white [&_.btn-primary]:text-ink [&_.btn-primary:hover]:bg-slate-100">{children}</div>}
        </div>
      </div>
    </section>
  );
}

export function PlanCard({ plan, brand, locationId }: { plan: Plan; brand?: Brand; locationId?: number }) {
  const quote = plan.billing_unit === 'quote';
  const dark = plan.featured;
  const href = quote ? `/contact?interest=${encodeURIComponent(plan.name)}` : `/book?plan=${plan.id}${locationId ? `&location=${locationId}` : ''}`;
  return (
    <article className={`lift flex flex-col rounded-3xl p-7 ${dark ? 'bg-gradient-to-br from-slate-800 to-slate-950 text-white shadow-xl' : 'card'}`}>
      <div className="flex min-h-6 items-center justify-between gap-2">
        {brand ? <BrandChip brand={brand} /> : <span className="text-xs font-medium opacity-60">All centres</span>}
        {plan.original_price && plan.original_price > plan.price
          ? <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-xs font-bold text-white shadow-md shadow-red-600/30"><span className="pulse-dot" />{Math.round((1 - plan.price / plan.original_price) * 100)}% OFF</span>
          : dark && <span className="rounded-full bg-teal-400/20 px-2.5 py-1 text-xs font-semibold text-teal-200">Popular</span>}
      </div>
      <h3 className="mt-5 text-2xl">{plan.name}</h3>
      <p className={`mt-1.5 text-sm ${dark ? 'text-white/65' : 'text-muted'}`}>{plan.description}</p>
      <p className="mt-6 flex flex-wrap items-baseline gap-2">
        {quote ? <span className="font-display text-3xl font-semibold">On request</span> : (
          <>
            <span className={`font-display text-4xl font-semibold tracking-tight ${plan.original_price && plan.original_price > plan.price ? (dark ? 'text-amber-300' : 'text-orange-600') : ''}`}>{rupees(plan.price)}</span>
            {plan.original_price && plan.original_price > plan.price && <s className="opacity-50">{rupees(plan.original_price)}</s>}
            <span className="text-sm opacity-60">{priceSuffix(plan)}</span>
          </>
        )}
      </p>
      <ul className={`mb-8 mt-6 space-y-2.5 border-t pt-6 text-sm ${dark ? 'border-white/15' : 'border-ink/10'}`}>
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-3"><span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${dark ? 'bg-teal-400/20 text-teal-200' : 'bg-accent/15 text-accent-dark'}`}><Check className="size-3" strokeWidth={3} aria-hidden /></span>{feature}</li>
        ))}
      </ul>
      <Link href={href} className={`${plan.original_price && plan.original_price > plan.price ? 'btn-deal' : dark ? 'btn-white' : 'btn-primary'} mt-auto`} data-track={`Plan: ${brand?.name || ''} ${plan.name}`}>
        {quote ? 'Get a quote' : 'Book now'}
      </Link>
    </article>
  );
}

export function BrandChip({ brand }: { brand: Brand }) {
  const tone = brand.accent === 'platinum' ? 'bg-slate-100 text-slate-700 ring-slate-300' : 'bg-amber-50 text-amber-800 ring-amber-200';
  return <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ring-1 ${tone}`}>{brand.name}</span>;
}

export function LocationCard({ location, brand }: { location: Location; brand?: Brand }) {
  return (
    <Link href={`/locations/${location.slug}`} className="group relative isolate flex aspect-[3/4] flex-col justify-between overflow-hidden rounded-3xl p-3">
      <Photo src={location.image_url} alt={`Work2Gather ${location.name}, ${location.area}`} sizes="(max-width: 640px) 100vw, 25vw" className="-z-10 transition duration-700 group-hover:scale-105" />
      <span className="self-start">{brand && <BrandChip brand={brand} />}</span>
      <span className="glass-dark block rounded-2xl p-4">
        <span className="flex items-center gap-1.5 text-xs text-white/70"><MapPin className="size-3.5" aria-hidden />{location.area}</span>
        <span className="mt-1 flex items-center justify-between gap-2 font-display text-xl font-semibold leading-tight">{location.name}<ArrowRight className="size-4 shrink-0 transition group-hover:translate-x-1" aria-hidden /></span>
      </span>
    </Link>
  );
}

export function Faq({ items }: { items: { id: number; question: string; answer: string }[] }) {
  return (
    <div className="space-y-2.5">
      {items.map((item) => (
        <details key={item.id} className="group card px-6 open:bg-white/90">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold">
            {item.question}
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-lg shadow-sm transition group-open:rotate-45" aria-hidden>+</span>
          </summary>
          <p className="pb-6 text-sm leading-relaxed text-muted">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}

export function CtaBand({ title = 'Come and see it for yourself.', lead = 'Try a day with us, or drop by for a quick tour.' }: { title?: string; lead?: string }) {
  return (
    <section className="px-3 pb-3">
      <div className="relative isolate mx-auto max-w-[96rem] overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-900 via-slate-900 to-teal-900 px-6 py-16 text-center text-white sm:py-24">
        <div aria-hidden className="float absolute -left-24 -top-24 -z-10 size-80 rounded-full bg-teal-400/25 blur-3xl" />
        <div aria-hidden className="float absolute -bottom-32 right-0 -z-10 size-96 rounded-full bg-orange-400/25 blur-3xl [animation-delay:-4s]" />
        <div className="glass-dark mx-auto max-w-3xl rounded-[1.75rem] px-6 py-12 sm:px-12">
          <h2 className="text-3xl font-semibold leading-tight sm:text-5xl">{title}</h2>
          <p className="mx-auto mt-4 max-w-xl text-white/75">{lead}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/book" className="btn-deal" data-track="CTA: Book a seat">Book a seat</Link>
            <Link href="/contact" className="btn-light" data-track="CTA: Schedule a visit">Schedule a visit</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
