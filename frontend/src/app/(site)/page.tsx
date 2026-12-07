import Link from 'next/link';
import { Star, ArrowRight } from 'lucide-react';
import { getSite, getPosts } from '@/lib/api';
import { pageMeta } from '@/lib/seo';
import { SITE_URL } from '@/lib/config';
import { rupees, niceDate } from '@/lib/format';
import { CtaBand, Faq, Heading, Icon, JsonLd, LocationCard, Photo, BrandChip } from '@/components/ui';
import { QuickBook } from '@/components/QuickBook';

export async function generateMetadata() {
  const { site } = await getSite();
  return { ...pageMeta({ title: site.seo_title, description: site.seo_description, path: '/' }), keywords: site.seo_keywords };
}

export default async function Home() {
  const [data, posts] = await Promise.all([getSite(), getPosts()]);
  const { site, brands, locations, plans, offers, pages, amenities, gallery, testimonials, clients, faqs } = data;
  const dayPass = plans.find((p) => p.kind === 'day_pass');
  const offer = offers.find((o) => o.kind === 'day_pass') || offers[0];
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

      <section className="relative isolate overflow-hidden bg-ink text-white">
        <Photo src={site.hero_image_url} alt="Inside a Work2Gather centre" priority className="-z-10 opacity-55" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/75 to-ink/20" />
        <div className="wrap pb-10 pt-16 sm:pt-24">
          <p className="eyebrow !text-[#ff9ba0]">{site.hero_eyebrow}</p>
          <h1 className="mt-4 max-w-3xl text-5xl font-semibold leading-[1.05] sm:text-6xl lg:text-7xl">{site.hero_title}</h1>
          <p className="mt-6 max-w-xl text-lg text-white/80">{site.hero_subtitle}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            {dayPass && (
              <Link href={`/book?plan=${dayPass.id}`} className="btn-primary !px-7 !py-4 !text-base" data-track="Hero: Day pass">
                Day pass {rupees(dayPass.price)} <ArrowRight className="size-5" aria-hidden />
              </Link>
            )}
            {site.rating && (
              <a href={site.reviews_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm">
                <span className="flex text-[#fbbc04]" aria-hidden>{[1, 2, 3, 4, 5].map((i) => <Star key={i} className="size-4 fill-current" />)}</span>
                <span><b>{site.rating}</b> on Google · {site.review_count} reviews</span>
              </a>
            )}
          </div>
          <div className="mt-12"><QuickBook locations={locations} plans={plans} /></div>
        </div>
      </section>

      {offer && dayPass && (
        <section className="wrap -mb-4 pt-12">
          <div className="grid overflow-hidden rounded-[2rem] bg-ink text-white md:grid-cols-2">
            <div className="p-8 sm:p-12">
              <span className="rounded-full bg-coral px-3 py-1 text-xs font-bold uppercase">{offer.badge || 'Offer'}</span>
              <p className="mt-6 flex items-end gap-3">
                <span className="font-display text-7xl font-semibold sm:text-8xl">{rupees(dayPass.price)}</span>
                <span className="pb-3 text-white/60">{dayPass.original_price ? <s>{rupees(dayPass.original_price)}</s> : null} per day</span>
              </p>
              <h2 className="mt-4 text-2xl font-semibold">{offer.title}</h2>
              <p className="mt-2 text-white/75">{offer.subtitle}</p>
              <ul className="mt-5 flex flex-wrap gap-2 text-sm">
                {dayPass.features.map((f) => <li key={f} className="rounded-full border border-white/20 px-3 py-1">{f}</li>)}
              </ul>
              <Link href={`/book?plan=${dayPass.id}`} className="btn mt-8 bg-white text-ink hover:bg-cream" data-track="Offer: Grab day pass">Grab your day pass</Link>
            </div>
            <div className="relative min-h-64"><Photo src={offer.image_url} alt="Open desks ready for a day pass" sizes="(max-width: 768px) 100vw, 50vw" /></div>
          </div>
        </section>
      )}

      <section className="wrap section">
        <Heading eyebrow="Two ways to Work2Gather" title="Choose your experience" lead="Same community and support, two distinct moods." center />
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {brands.map((brand) => {
            const from = plans.filter((p) => p.brand_id === brand.id && p.billing_unit === 'month').sort((a, b) => a.price - b.price)[0];
            return (
              <article key={brand.id} className={`card overflow-hidden ${brand.accent === 'platinum' ? '!border-platinum/30' : '!border-gold/30'}`}>
                <div className="relative aspect-[16/9]"><Photo src={brand.image_url} alt={`${brand.name} workspace`} sizes="(max-width: 768px) 100vw, 50vw" /></div>
                <div className="p-7">
                  <BrandChip brand={brand} />
                  <h3 className="mt-4 text-2xl font-semibold">{brand.tagline}</h3>
                  <p className="mt-2 text-muted">{brand.description}</p>
                  <ul className="mt-4 grid gap-1.5 text-sm sm:grid-cols-2">
                    {brand.features.map((f) => <li key={f} className="flex gap-2"><Icon name="check" className="mt-0.5 size-4 shrink-0 text-plum" />{f}</li>)}
                  </ul>
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                    {from && <p className="text-sm text-muted">Monthly from <b className="font-display text-2xl text-ink">{rupees(from.price)}</b></p>}
                    <Link href={`/brands/${brand.slug}`} className="btn-ghost">Explore {brand.name}</Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="bg-white">
        <div className="wrap section">
          <Heading eyebrow="Solutions" title="Whatever shape your work takes" />
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {solutions.map((s) => (
              <Link key={s.slug} href={`/solutions/${s.slug}`} className="group relative isolate flex min-h-72 flex-col justify-end overflow-hidden rounded-3xl p-6 text-white">
                <Photo src={s.image_url} alt="" sizes="(max-width: 640px) 100vw, 33vw" className="-z-10 transition duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/55 to-transparent" />
                <h3 className="text-2xl font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-white/80">{s.summary}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap section">
        <Heading eyebrow="Included" title="Everything a good office needs" lead="No set-up, no vendor calls, no surprise bills for the basics." />
        <ul className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {amenities.map((a) => (
            <li key={a.id} className="card flex items-center gap-3 !rounded-2xl p-4">
              <span className="rounded-xl bg-plum/8 p-2.5 text-plum"><Icon name={a.icon} className="size-5" /></span>
              <span className="text-sm font-bold">{a.name}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-sand">
        <div className="wrap section">
          <Heading eyebrow="Our centres" title={`${locations.length} addresses in Bengaluru`} />
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {locations.map((l) => <LocationCard key={l.id} location={l} brand={brands.find((b) => b.id === l.brand_id)} />)}
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Heading eyebrow="Look around" title="Real spaces, real photos" />
          <Link href="/gallery" className="btn-ghost">Full gallery</Link>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
          {gallery.slice(0, 6).map((g, i) => (
            <div key={g.id} className={`relative overflow-hidden rounded-2xl ${i === 0 ? 'col-span-2 row-span-2 aspect-square' : 'aspect-square'}`}>
              <Photo src={g.image_url} alt={g.caption || 'Work2Gather workspace'} sizes="(max-width: 768px) 50vw, 33vw" />
            </div>
          ))}
        </div>
      </section>

      {testimonials.length > 0 && (
        <section className="bg-ink text-white">
          <div className="wrap section">
            <p className="eyebrow !text-[#ff9ba0]">Members</p>
            <h2 className="h2">People who work here, say it best</h2>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {testimonials.slice(0, 6).map((t) => (
                <figure key={t.id} className="rounded-3xl border border-white/10 bg-white/5 p-6">
                  <span className="flex text-[#fbbc04]" aria-label={`${t.rating} out of 5 stars`}>{Array.from({ length: Math.min(5, t.rating) }, (_, i) => <Star key={i} className="size-4 fill-current" aria-hidden />)}</span>
                  <blockquote className="mt-4 text-white/85">“{t.quote}”</blockquote>
                  <figcaption className="mt-5 text-sm"><b>{t.name}</b><span className="block text-white/55">{t.role}</span></figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {clients.length > 0 && (
        <section className="overflow-hidden border-b border-ink/8 bg-white py-10" aria-label="Companies that have worked with us">
          <p className="mb-6 text-center text-xs font-bold uppercase tracking-[0.2em] text-muted">Teams that work with us</p>
          <div className="marquee items-center gap-14">
            {[...clients, ...clients].map((c, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={`${c.id}-${i}`} src={c.logo_url} alt={i < clients.length ? c.name : ''} loading="lazy" className="h-12 w-auto object-contain" />
            ))}
          </div>
        </section>
      )}

      <section className="wrap section grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <Heading eyebrow="FAQ" title="Good questions" lead="Anything else, just call or WhatsApp us." />
        <Faq items={faqs} />
      </section>

      {posts.length > 0 && (
        <section className="wrap pb-20">
          <Heading eyebrow="From the blog" title="Ideas for better workdays" />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {posts.slice(0, 3).map((p) => (
              <Link key={p.slug} href={`/blog/${p.slug}`} className="card group overflow-hidden">
                <div className="relative aspect-[16/10] overflow-hidden"><Photo src={p.cover_url} alt="" sizes="(max-width: 768px) 100vw, 33vw" className="transition duration-500 group-hover:scale-105" /></div>
                <div className="p-5">
                  <p className="text-xs text-muted">{niceDate(p.published_at)}</p>
                  <h3 className="mt-2 text-lg font-semibold">{p.title}</h3>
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
