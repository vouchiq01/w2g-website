import Link from 'next/link';
import { Star, ArrowRight, ArrowUpRight } from 'lucide-react';
import { getSite, getPosts } from '@/lib/api';
import { pageMeta } from '@/lib/seo';
import { SITE_URL } from '@/lib/config';
import { rupees, niceDate } from '@/lib/format';
import { BrandChip, CtaBand, Faq, Heading, Icon, JsonLd, Photo } from '@/components/ui';
import { HeroBooking } from '@/components/HeroBooking';
import { ReserveHere } from '@/components/ReserveHere';

export async function generateMetadata() {
  const { site } = await getSite();
  return { ...pageMeta({ title: site.seo_title, description: site.seo_description, path: '/' }), keywords: site.seo_keywords };
}

export default async function Home() {
  const [data, posts] = await Promise.all([getSite(), getPosts()]);
  const { site, brands, locations, plans, offers, pages, amenities, gallery, testimonials, clients, faqs } = data;
  const dayPass = plans.find((p) => p.kind === 'day_pass');
  const offer = offers.find((o) => o.kind !== 'day_pass');
  const solutions = pages.filter((p) => p.type === 'solution');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': `${SITE_URL}/#org`, name: site.name, url: SITE_URL, email: site.email, telephone: site.phone, sameAs: [site.instagram, site.facebook, site.linkedin, site.youtube].filter(Boolean) },
      ...locations.map((l) => ({
        '@type': 'CoworkingSpace', name: `${site.name} ${l.name}`, url: `${SITE_URL}/locations/${l.slug}`, telephone: l.phone || site.phone, image: l.image_url || undefined,
        address: { '@type': 'PostalAddress', streetAddress: l.address, addressLocality: l.city, addressRegion: 'Karnataka', postalCode: l.pincode, addressCountry: 'IN' },
        parentOrganization: { '@id': `${SITE_URL}/#org` },
      })),
      { '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />

      {/* First screen: headline over the photo, with a working day pass booking in frosted glass. */}
      <section className="px-3 pt-3">
        <div className="relative isolate mx-auto max-w-[96rem] overflow-hidden rounded-[2rem] bg-slate-900 text-white">
          <Photo src={site.hero_image_url} alt="Inside a Work2Gather centre" priority sizes="100vw" className="-z-20" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/80 via-slate-950/45 to-slate-950/10" />
          <div aria-hidden className="float absolute -left-20 bottom-0 -z-10 size-72 rounded-full bg-teal-400/25 blur-3xl" />
          <div className="grid gap-6 px-4 py-7 sm:px-10 sm:py-12 lg:min-h-[calc(100dvh-9rem)] lg:grid-cols-[1fr_27rem] lg:items-center lg:gap-10 xl:grid-cols-[1fr_29rem]">
            <div>
              <p className="eyebrow rise !border-white/25 !bg-white/15 !text-white">{site.hero_eyebrow}</p>
              <h1 style={{ '--d': '120ms' } as React.CSSProperties} className="rise mt-4 max-w-2xl text-4xl font-semibold leading-[1.05] sm:text-6xl xl:text-[4.25rem]">{site.hero_title}</h1>
              <p style={{ '--d': '240ms' } as React.CSSProperties} className="rise mt-5 max-w-lg text-base leading-relaxed text-white/80 max-sm:hidden sm:text-lg">{site.hero_subtitle}</p>
              <div style={{ '--d': '360ms' } as React.CSSProperties} className="rise mt-4 flex flex-wrap items-center gap-2 sm:mt-6">
                {site.rating && (
                  <a href={site.reviews_url} target="_blank" rel="noopener noreferrer" className="glass-dark flex items-center gap-2 rounded-full px-4 py-2 text-sm">
                    <Star className="size-4 fill-amber-300 text-amber-300" aria-hidden />
                    <span><b className="font-semibold">{site.rating}</b> on Google · {site.review_count} reviews</span>
                  </a>
                )}
                <span className="glass-dark rounded-full px-4 py-2 text-sm max-sm:hidden">{site.hours_label}</span>
              </div>
            </div>
            {dayPass ? <div className="pop" style={{ '--d': '250ms' } as React.CSSProperties}><HeroBooking locations={locations} plan={dayPass} whatsapp={site.whatsapp} /></div> : (
              <Link href="/book" className="btn-white self-center justify-self-start">Book a space</Link>
            )}
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="grid gap-5 md:grid-cols-2">
          {brands.map((brand) => {
            const from = plans.filter((p) => p.brand_id === brand.id && p.billing_unit === 'month').sort((a, b) => a.price - b.price)[0];
            return (
              <Link key={brand.id} href={`/brands/${brand.slug}`} className="group relative isolate flex min-h-[30rem] flex-col justify-end overflow-hidden rounded-[2rem] p-3 text-white">
                <Photo src={brand.image_url} alt={`${brand.name} workspace`} sizes="(max-width: 768px) 100vw, 50vw" className="-z-10 transition duration-700 group-hover:scale-105" />
                <span className="absolute left-5 top-5"><BrandChip brand={brand} /></span>
                <span className="glass-dark block rounded-3xl p-6">
                  <span className="block font-display text-2xl font-semibold leading-tight sm:text-3xl">{brand.tagline}</span>
                  <span className="mt-2 block max-w-md text-sm leading-relaxed text-white/75">{brand.description}</span>
                  <span className="mt-4 flex flex-wrap gap-2">
                    {brand.features.map((f) => <span key={f} className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium">{f}</span>)}
                  </span>
                  <span className="mt-5 flex items-center justify-between border-t border-white/15 pt-4 text-sm">
                    {from ? <span className="text-white/70">Monthly from <b className="font-display text-xl font-semibold text-white">{rupees(from.price)}</b></span> : <span />}
                    <span className="grid size-10 place-items-center rounded-full bg-white text-ink transition duration-300 group-hover:rotate-45 group-hover:bg-amber-300"><ArrowUpRight className="size-5 -rotate-45 transition duration-300 group-hover:rotate-0" aria-hidden /></span>
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="wrap pb-16 sm:pb-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Heading eyebrow="Solutions" title="Whatever shape your work takes." />
          <Link href="/pricing" className="btn-ghost">See all prices</Link>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {solutions.map((s) => (
            <Link key={s.slug} href={`/solutions/${s.slug}`} className="card lift group p-3">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl"><Photo src={s.image_url} alt="" sizes="(max-width: 640px) 100vw, 33vw" className="transition duration-700 group-hover:scale-105" /></div>
              <div className="flex items-start justify-between gap-3 p-4">
                <div>
                  <h3 className="text-xl">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted">{s.summary}</p>
                </div>
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white shadow-sm transition group-hover:bg-ink group-hover:text-white"><ArrowUpRight className="size-4" aria-hidden /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="wrap pb-16 sm:pb-24">
        <div className="card p-6 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:items-center">
            <Heading eyebrow="Included" title="You bring the laptop." lead="Everything else is ready when you walk in." />
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {amenities.map((a) => (
                <li key={a.id} className="group flex items-center gap-3 rounded-2xl border border-white bg-white/70 p-3.5 text-sm font-medium transition duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-lg">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent-dark transition duration-300 group-hover:rotate-6 group-hover:scale-110 group-hover:bg-accent group-hover:text-white"><Icon name={a.icon} className="size-[18px]" /></span>{a.name}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="wrap pb-16 sm:pb-24">
        <Heading eyebrow="Our centres" title={`${locations.length} addresses in Bengaluru.`} />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {locations.map((l) => (
            <article key={l.id} className="group relative isolate flex aspect-[3/4] flex-col justify-between overflow-hidden rounded-3xl p-3">
              <Link href={`/locations/${l.slug}`} aria-label={`${l.name}, ${l.area}`} className="absolute inset-0">
                <Photo src={l.image_url} alt={`Work2Gather ${l.name}, ${l.area}`} sizes="(max-width: 640px) 100vw, 25vw" className="-z-10 transition duration-700 group-hover:scale-105" />
              </Link>
              <span className="pointer-events-none self-start">{(() => { const b = brands.find((x) => x.id === l.brand_id); return b ? <BrandChip brand={b} /> : null; })()}</span>
              <div className="glass-dark pointer-events-none rounded-2xl p-4">
                <p className="text-xs text-white/70">{l.area}</p>
                <h3 className="mt-1 text-lg leading-tight">{l.name}</h3>
                {dayPass && <p className="mt-3"><ReserveHere locationId={l.id} name={l.name} /></p>}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="wrap pb-16 sm:pb-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Heading eyebrow="Look around" title="Real spaces, real photographs." />
          <Link href="/gallery" className="btn-ghost">Full gallery</Link>
        </div>
        <div className="mt-10 grid auto-rows-[10rem] grid-cols-2 gap-3 md:auto-rows-[15rem] md:grid-cols-4">
          {gallery.slice(0, 7).map((g, i) => (
            <div key={g.id} className={`group relative overflow-hidden rounded-3xl ${i === 0 ? 'col-span-2 row-span-2' : i >= 5 ? 'col-span-2' : ''}`}>
              <Photo src={g.image_url} alt={g.caption || 'Work2Gather workspace'} sizes="(max-width: 768px) 50vw, 33vw" className="transition duration-700 group-hover:scale-110" />
            </div>
          ))}
        </div>
      </section>

      {testimonials.length > 0 && (
        <section className="wrap pb-16 sm:pb-24">
          <Heading eyebrow="Members" title="They get work done here." />
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {testimonials.slice(0, 6).map((t) => (
              <figure key={t.id} className="card lift flex flex-col justify-between p-7">
                <div>
                  <span className="flex gap-0.5 text-amber-400" aria-label={`${t.rating} out of 5 stars`}>{Array.from({ length: Math.min(5, t.rating) }, (_, n) => <Star key={n} className="wiggle size-4 fill-current" style={{ animationDelay: `${n * 140}ms` }} aria-hidden />)}</span>
                  <blockquote className="mt-4 leading-relaxed text-ink/85">“{t.quote}”</blockquote>
                </div>
                <figcaption className="mt-6 text-sm font-semibold">{t.name}<span className="block font-normal text-muted">{t.role}</span></figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {clients.length > 0 && (
        <section className="wrap pb-16 sm:pb-24" aria-label="Companies that have worked with us">
          <div className="card overflow-hidden py-7">
            <p className="mb-5 text-center text-xs font-semibold text-muted">Teams that work with us</p>
            <div className="marquee items-center gap-16 pr-16">
              {[...clients, ...clients].map((c, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={`${c.id}-${i}`} src={c.logo_url} alt={i < clients.length ? c.name : ''} loading="lazy" className="h-10 w-auto object-contain opacity-80" />
              ))}
            </div>
          </div>
        </section>
      )}

      {offer && (
        <section className="wrap pb-16 sm:pb-24">
          <div className="deal-card relative grid overflow-hidden rounded-[2rem] border border-white/70 shadow-[0_24px_60px_-28px_rgba(234,88,12,0.55)] md:grid-cols-2">
            <div aria-hidden className="float absolute -left-16 -top-16 size-64 rounded-full bg-yellow-300/50 blur-3xl" />
            <div className="relative p-8 sm:p-12">
              <p className="inline-flex items-center gap-2 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-white shadow-lg shadow-red-600/30"><span className="pulse-dot" />{offer.badge || 'Offer'}</p>
              <h2 className="h2 !text-slate-900">{offer.title}</h2>
              <p className="lead !text-slate-700">{offer.subtitle}</p>
              <Link href="/offers" className="btn-primary mt-8" data-track={`Offer: ${offer.title}`}>See offers <ArrowRight className="size-4" aria-hidden /></Link>
            </div>
            <div className="relative min-h-72"><Photo src={offer.image_url} alt="" sizes="(max-width: 768px) 100vw, 50vw" className="transition duration-700 hover:scale-105" /></div>
          </div>
        </section>
      )}

      <section className="wrap grid gap-10 pb-16 sm:pb-24 lg:grid-cols-[1fr_1.6fr]">
        <Heading eyebrow="FAQ" title="Good questions." lead="Anything else, just call or WhatsApp us." />
        <Faq items={faqs} />
      </section>

      {posts.length > 0 && (
        <section className="wrap pb-16 sm:pb-24">
          <Heading eyebrow="From the blog" title="Ideas for better workdays." />
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {posts.slice(0, 3).map((p) => (
              <Link key={p.slug} href={`/blog/${p.slug}`} className="card lift group p-3">
                <div className="relative aspect-[16/10] overflow-hidden rounded-2xl"><Photo src={p.cover_url} alt="" sizes="(max-width: 768px) 100vw, 33vw" className="transition duration-700 group-hover:scale-105" /></div>
                <div className="p-4">
                  <p className="text-xs font-medium text-muted">{niceDate(p.published_at)}</p>
                  <h3 className="mt-2 text-xl leading-snug">{p.title}</h3>
                  <p className="mt-2 text-sm text-muted">{p.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <CtaBand />
    </>
  );
}
