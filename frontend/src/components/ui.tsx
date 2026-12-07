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
  if (!src) return <div className={`absolute inset-0 bg-gradient-to-br from-plum to-ink ${className}`} />;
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
    <section className="relative isolate overflow-hidden bg-ink text-white">
      {image && (
        <>
          <Photo src={image} alt="" priority className="-z-10 opacity-45" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/80 to-ink/30" />
        </>
      )}
      <div className="wrap py-20 sm:py-28">
        {eyebrow && <p className="eyebrow !text-[#ff9ba0]">{eyebrow}</p>}
        <h1 className="mt-3 max-w-3xl text-4xl font-semibold sm:text-5xl">{title}</h1>
        {lead && <p className="mt-5 max-w-2xl text-lg text-white/80">{lead}</p>}
        {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
      </div>
    </section>
  );
}

export function PlanCard({ plan, brand, locationId }: { plan: Plan; brand?: Brand; locationId?: number }) {
  const quote = plan.billing_unit === 'quote';
  const href = quote ? `/contact?interest=${encodeURIComponent(plan.name)}` : `/book?plan=${plan.id}${locationId ? `&location=${locationId}` : ''}`;
  return (
    <article className={`card flex flex-col p-6 ${plan.featured ? 'ring-2 ring-coral' : ''}`}>
      <div className="flex min-h-6 items-center justify-between gap-2">
        {brand ? <BrandChip brand={brand} /> : <span className="text-xs font-bold uppercase tracking-wider text-muted">All centres</span>}
        {plan.featured && <span className="rounded-full bg-coral/10 px-2.5 py-1 text-[11px] font-bold text-coral">Popular</span>}
      </div>
      <h3 className="mt-4 text-xl font-semibold">{plan.name}</h3>
      <p className="mt-1.5 text-sm text-muted">{plan.description}</p>
      <p className="mt-5 flex items-baseline gap-2">
        {quote ? <span className="font-display text-3xl font-semibold">Custom quote</span> : (
          <>
            <span className="font-display text-3xl font-semibold">{rupees(plan.price)}</span>
            {plan.original_price && plan.original_price > plan.price && <s className="text-muted">{rupees(plan.original_price)}</s>}
            <span className="text-sm text-muted">{priceSuffix(plan)}</span>
          </>
        )}
      </p>
      <ul className="mt-5 mb-6 space-y-2 text-sm">
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-plum" aria-hidden />{feature}</li>
        ))}
      </ul>
      <Link href={href} className={`${plan.featured ? 'btn-primary' : 'btn-ghost'} mt-auto`} data-track={`Plan: ${brand?.name || ''} ${plan.name}`}>
        {quote ? 'Get a quote' : 'Book now'}
      </Link>
    </article>
  );
}

export function BrandChip({ brand }: { brand: Brand }) {
  const tone = brand.accent === 'platinum' ? 'bg-platinum-soft text-platinum' : 'bg-gold-soft text-gold';
  return <span className={`inline-block rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider ${tone}`}>{brand.name}</span>;
}

export function LocationCard({ location, brand }: { location: Location; brand?: Brand }) {
  return (
    <Link href={`/locations/${location.slug}`} className="card group flex flex-col overflow-hidden">
      <div className="relative aspect-[4/3] overflow-hidden">
        <Photo src={location.image_url} alt={`Work2Gather ${location.name}, ${location.area}`} sizes="(max-width: 640px) 100vw, 25vw" className="transition duration-500 group-hover:scale-105" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        {brand && <div><BrandChip brand={brand} /></div>}
        <h3 className="mt-3 text-lg font-semibold">{location.name}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><MapPin className="size-4" aria-hidden />{location.area}, {location.city}</p>
        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-coral">View centre <ArrowRight className="size-4" aria-hidden /></span>
      </div>
    </Link>
  );
}

export function Faq({ items }: { items: { id: number; question: string; answer: string }[] }) {
  return (
    <div className="divide-y divide-ink/10 border-y border-ink/10">
      {items.map((item) => (
        <details key={item.id} className="group py-1">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-bold">
            {item.question}
            <span className="text-2xl font-light text-coral transition group-open:rotate-45" aria-hidden>+</span>
          </summary>
          <p className="pb-5 text-muted">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}

export function CtaBand({ title = 'Come and see it for yourself', lead = 'Try a day with us, or drop by for a quick tour.' }: { title?: string; lead?: string }) {
  return (
    <section className="wrap pb-20">
      <div className="rounded-[2rem] bg-gradient-to-br from-plum-dark via-plum to-coral px-6 py-14 text-center text-white sm:px-12">
        <h2 className="text-3xl font-semibold sm:text-4xl">{title}</h2>
        <p className="mx-auto mt-3 max-w-xl text-white/85">{lead}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/book" className="btn bg-white text-ink hover:bg-cream" data-track="CTA: Book a seat">Book a seat</Link>
          <Link href="/contact" className="btn-light" data-track="CTA: Schedule a visit">Schedule a visit</Link>
        </div>
      </div>
    </section>
  );
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
