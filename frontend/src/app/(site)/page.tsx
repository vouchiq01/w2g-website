import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getSite, getPosts } from '@/lib/api';
import { pageMeta } from '@/lib/seo';
import { SITE_URL } from '@/lib/config';
import { mapLink, niceDate, rupees } from '@/lib/format';
import { BrandChip, CtaBand, Faq, JsonLd, More, Photo, Tri } from '@/components/ui';
import { HeroBooking } from '@/components/HeroBooking';
import { ReserveHere } from '@/components/ReserveHere';
import { HeroPhotos, Quotes, Showcase, Stories, Tabs, type Story, type Tab } from '@/components/carousels';

export async function generateMetadata() {
  const { site } = await getSite();
  return { ...pageMeta({ title: site.seo_title, description: site.seo_description, path: '/' }), keywords: site.seo_keywords };
}

// One line under each photo in the gallery strip, by the photo's category in admin.
const ABOUT_ROOM: Record<string, string> = {
  interiors: 'The first thing you and your visitors see when you walk in.',
  meeting: 'For the discussions that need a door, a screen and a whiteboard.',
  cabins: 'Privacy for your team, with daylight still coming through.',
  workspace: 'Desks with room to spread out, and a good buzz around you.',
};

function Head({ eyebrow, light, bold, lead }: { eyebrow: string; light: string; bold: string; lead?: string }) {
  return (
    <div className="mx-auto max-w-4xl text-center">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-4 text-4xl font-light leading-[1.1] sm:text-[3.4rem]">{light} <span className="font-extrabold">{bold}</span></h2>
      {lead && <p className="mt-6 text-lg leading-relaxed">{lead}</p>}
    </div>
  );
}

function Tile({ href, title, image, className = '' }: { href: string; title: string; image: string; className?: string }) {
  return (
    <Link href={href} className={`group relative block overflow-hidden rounded-lg text-white ${className}`}>
      <Photo src={image} alt="" sizes="(max-width: 768px) 100vw, 33vw" className="transition duration-700 group-hover:scale-105" />
      <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/10 to-transparent" />
      <span className="relative flex items-start justify-between gap-3 p-8">
        <span className="text-3xl font-extrabold leading-tight">{title}</span>
        <ArrowRight className="mt-1 size-7 shrink-0 -translate-x-2 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" aria-hidden />
      </span>
    </Link>
  );
}

export default async function Home() {
  const [data, posts] = await Promise.all([getSite(), getPosts()]);
  const { site, offers, brands, locations, plans, pages, gallery, testimonials, clients, faqs } = data;
  const dayPass = plans.find((p) => p.kind === 'day_pass');
  const price = dayPass ? rupees(dayPass.price) : '';
  const was = dayPass?.original_price && dayPass.original_price > dayPass.price ? rupees(dayPass.original_price) : '';
  const offer = offers.find((o) => o.kind === 'day_pass') || offers[0];
  const solutions = pages.filter((p) => p.type === 'solution');
  const solution = (match: string) => solutions.find((p) => p.slug.includes(match));
  const link = (match: string) => (solution(match) ? `/solutions/${solution(match)!.slug}` : '/pricing');
  const photo = (match: string, fallback: string) => solution(match)?.image_url || fallback;
  const brand = (name: string) => brands.find((b) => b.slug.includes(name));
  const platinum = brand('platinum');
  const gold = brand('gold');

  // The first screen changes between the main photo, a desk photo and a meeting room photo.
  const heroPhotos = [
    { src: site.hero_image_url, alt: 'Inside Work2Gather' },
    ...['workspace', 'meeting'].flatMap((category) => {
      const g = gallery.find((x) => x.category === category);
      return g ? [{ src: g.image_url, alt: g.caption }] : [];
    }),
  ].filter((p, i, all) => p.src && all.findIndex((x) => x.src === p.src) === i);

  const stories: Story[] = [
    ...(dayPass ? [{ tag: 'Offer', title: `A full working day for ${price}`, text: `Any open desk, fast Wi-Fi, power backup, tea and coffee. Reserve online in under a minute and pay at the centre.${was ? ` Usually ${was}.` : ''}`, image: offer?.image_url || photo('day', ''), href: '/offers' }] : []),
    ...[platinum, gold].flatMap((b) => (b ? [{ tag: b.name, title: b.tagline, text: b.description, image: b.image_url, href: `/brands/${b.slug}` }] : [])),
    ...(solution('meeting') ? [{ tag: 'Meeting rooms', title: 'Meet clients somewhere that looks the part', text: 'A conference room with a screen and whiteboard, ready by the hour for reviews, interviews and pitches.', image: photo('meeting', ''), href: link('meeting') }] : []),
  ];

  const tabs: Tab[] = [
    { label: 'Freelancers', title: 'A real desk, without a membership', text: `Buy a ${price} pass on the days you want to get out of the house, and keep the rest of your week free.`, image: photo('day', site.hero_image_url), href: link('day') },
    { label: 'Remote workers', title: 'An office close to home', text: 'Take a dedicated desk month to month, with your own chair and a locker, and skip the long commute.', image: photo('cowork', site.hero_image_url), href: link('cowork') },
    { label: 'Startups', title: 'A private cabin for your team', text: 'Glass cabins with internet, power backup and housekeeping already running. Move in and get to work.', image: photo('managed', site.hero_image_url), href: link('cabin') },
    { label: 'Client meetings', title: 'A room that helps you make the case', text: 'Book the conference room by the hour, with a screen and whiteboard, and welcome guests at a proper reception.', image: photo('meeting', site.hero_image_url), href: link('meeting') },
  ];

  const rooms = gallery.slice(0, 6).map((g) => ({ image: g.image_url, title: g.caption || 'Work2Gather', text: ABOUT_ROOM[g.category] || '' }));
  const tile = (i: number, className: string) => {
    const s = solutions[i];
    return s ? <Tile key={s.slug} href={`/solutions/${s.slug}`} title={s.title} image={s.image_url} className={className} /> : null;
  };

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

      {/* First screen: the space, one line, and the booking card. */}
      <section className="relative flex min-h-[calc(100svh-2.75rem)] flex-col pt-24">
        <div className="absolute inset-x-0 bottom-16 top-0 overflow-hidden bg-navy">
          <HeroPhotos photos={heroPhotos} />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-black/10" />
          <div aria-hidden className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/60 to-transparent" />
          <div aria-hidden className="v-arc left-[30%] top-[14%] size-[95rem]" />
          <div aria-hidden className="v-arc left-[42%] top-[30%] size-[75rem]" />
        </div>

        <div className="relative mx-auto flex w-full max-w-[1430px] flex-1 flex-col justify-center px-4 py-6 text-white sm:px-12">
          <h1 className="rise text-[clamp(2.7rem,min(6.2vw,10.5vh),5.5rem)] leading-[1.02]">
            <span className="block font-light">{site.hero_title}</span>
            <span className="block font-extrabold">{site.name}.</span>
          </h1>
          <p style={{ animationDelay: '150ms' }} className="rise mt-4 max-w-3xl text-lg leading-relaxed sm:text-xl">
            Coworking in {site.hero_eyebrow}. {dayPass && <b>Your desk for the day is {price}{was && <> <s className="font-normal text-white/60">{was}</s></>}.</b>}
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[1222px] px-4 pb-4">
          {dayPass
            ? <HeroBooking locations={locations} plan={dayPass} whatsapp={site.whatsapp} />
            : <div id="book" className="rounded-lg bg-panel p-6 text-center"><Link href="/book" className="btn-primary">Book a space</Link></div>}
        </div>
      </section>

      {stories.length > 0 && (
        <section className="mx-auto max-w-[1222px] px-4 pt-20">
          <div><Stories items={stories} /></div>
        </section>
      )}

      {clients.length > 0 && (
        <section className="pt-24" aria-label="Companies that have worked with us">
          <Head eyebrow="Our members" light="Built for teams that" bold="show up" />
          <div className="mt-6 overflow-hidden sm:mt-14">
            <div className="marquee items-center gap-2 pr-2 sm:gap-10 sm:pr-10">
              {[...clients, ...clients].map((c, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={`${c.id}-${i}`} src={c.logo_url} alt={i < clients.length ? c.name : ''} loading="lazy" className="h-12 w-auto object-contain grayscale" />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Three overlapping circles with the numbers that matter. */}
      <section className="pt-24">
        <div className="mx-auto flex max-w-[1330px] flex-col items-center px-4 md:flex-row md:justify-center">
          {[
            { big: `${price} a day`, small: 'for a desk, Wi-Fi, power backup, tea and coffee.' },
            { big: `${locations.length} centres`, small: 'a short hop apart in Kasturi Nagar, Bengaluru.' },
            { big: `${site.rating} on Google`, small: `from ${site.review_count} reviews by people who have worked here.` },
          ].map((s, i) => (
            <div key={s.big} className={`flex aspect-square w-full max-w-[20rem] flex-col items-center justify-center rounded-full bg-tint p-10 text-center md:max-w-[29rem] ${i ? '-mt-5 md:-ml-7 md:mt-0' : ''}`}>
              <p className="text-4xl font-extrabold leading-tight lg:text-[2.75rem]">{s.big}</p>
              <p className="mt-4 max-w-[18rem] text-lg leading-snug">{s.small}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1430px] px-4 pt-28 sm:px-12">
        <Head eyebrow="What we offer" light="Everything behind a" bold="good workday" lead="Internet, power, housekeeping, security and coffee are our job. Take a seat for a day, a desk for a month, or a cabin for your whole team." />
        <div className="mt-10 text-center"><More href="/pricing">See plans</More></div>
        <div className="mt-20 grid gap-6 md:grid-cols-3 md:gap-8">
          <div className="flex flex-col gap-6 md:gap-8">
            {tile(0, 'h-[21rem]')}
            {testimonials.length > 0 && <div className="flex-1"><Quotes items={testimonials.slice(0, 4)} /></div>}
          </div>
          <div className="flex flex-col gap-6 md:gap-8">
            {tile(2, 'min-h-[29rem] flex-1')}
            {tile(1, 'min-h-[29rem] flex-1')}
          </div>
          <div className="flex flex-col gap-6 md:gap-8">
            {tile(3, 'h-[29rem]')}
            {tile(4, 'h-[21rem]')}
            <Link href="/pricing" className="group flex min-h-56 flex-1 flex-col justify-between rounded-lg bg-accent p-9 text-white">
              <ArrowRight className="size-14 self-end transition group-hover:translate-x-2" aria-hidden />
              <span className="text-2xl font-extrabold">See all workspaces</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1430px] px-4 pt-28 sm:px-12">
        <h2 className="mb-14 text-center text-3xl sm:text-4xl">What can Work2Gather do for you?</h2>
        <div><Tabs items={tabs} /></div>
      </section>

      {rooms.length > 0 && (
        <section className="v-deep relative mt-28 overflow-hidden px-4 py-24 text-white">
          <div aria-hidden className="v-arc left-[-12%] top-24 size-[90rem]" />
          <div aria-hidden className="v-arc -right-[8%] -top-40 size-[80rem]" />
          <div className="relative mb-14 text-center">
            <p className="text-lg font-bold text-lite">Look inside</p>
            <h2 className="mt-4 text-4xl font-light sm:text-[3.4rem]">Real rooms, <span className="font-extrabold">real photos</span></h2>
          </div>
          <div className="relative"><Showcase items={rooms} /></div>
        </section>
      )}

      <section className="mx-auto max-w-[1222px] px-4 pt-28">
        <Head eyebrow="Find us" light="Two centres," bold="one neighbourhood" />
        <div className="mt-14 grid gap-8 md:grid-cols-2">
          {locations.map((l) => {
            const b = brands.find((x) => x.id === l.brand_id);
            return (
              <article key={l.id} className="overflow-hidden rounded-lg bg-panel">
                <Link href={`/locations/${l.slug}`} className="relative block aspect-[16/10]">
                  <Photo src={l.image_url} alt={`Work2Gather ${l.name}`} sizes="(max-width: 768px) 100vw, 600px" />
                  {b && <span className="absolute left-5 top-5"><BrandChip brand={b} /></span>}
                </Link>
                <div className="p-7 sm:p-9">
                  <h3 className="text-2xl">{l.name}</h3>
                  <p className="mt-2 leading-relaxed">{l.address} {l.pincode}</p>
                  <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 font-bold">
                    {dayPass && <ReserveHere locationId={l.id} name={l.name} />}
                    <a href={mapLink(l.map_query || l.address)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3">Get directions <Tri className="size-3.5 text-accent" /></a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-[900px] px-4 pt-28">
        <Head eyebrow="Questions" light="Before you" bold="book" />
        <div className="mt-12"><Faq items={faqs} /></div>
      </section>

      {posts.length > 0 && (
        <section className="mx-auto max-w-[1222px] px-4 pt-28">
          <Head eyebrow="From the blog" light="Ideas for" bold="better workdays" />
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {posts.slice(0, 3).map((p) => (
              <Link key={p.slug} href={`/blog/${p.slug}`} className="group overflow-hidden rounded-lg bg-panel">
                <span className="relative block aspect-[16/10] overflow-hidden"><Photo src={p.cover_url} alt="" sizes="(max-width: 768px) 100vw, 33vw" className="transition duration-700 group-hover:scale-105" /></span>
                <span className="block p-6">
                  <span className="block text-sm text-muted">{niceDate(p.published_at)}</span>
                  <span className="mt-2 block text-xl font-extrabold leading-snug">{p.title}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="pt-24"><CtaBand /></div>
    </>
  );
}
