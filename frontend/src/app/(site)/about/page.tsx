import { getSite } from '@/lib/api';
import { pageMeta, breadcrumbs } from '@/lib/seo';
import { CtaBand, Icon, JsonLd, PageHero, Photo } from '@/components/ui';

export async function generateMetadata() {
  const { site } = await getSite();
  return pageMeta({ title: 'About Work2Gather | Coworking Community in Bangalore', description: site.about_body.slice(0, 158), path: '/about' });
}

export default async function About() {
  const { site, amenities, locations } = await getSite();
  const stats = [
    [String(locations.length), 'centres in Bengaluru'],
    [site.rating ? `${site.rating}★` : '', `Google rating, ${site.review_count} reviews`],
    [String(amenities.length), 'amenities included'],
  ].filter(([value]) => value);
  return (
    <>
      <JsonLd data={breadcrumbs([['About', '/about']])} />
      <PageHero eyebrow="About us" title={site.about_title} />
      <section className="wrap section grid items-center gap-12 lg:grid-cols-2">
        <div className="space-y-4 text-lg leading-relaxed text-muted">
          {site.about_body.split('\n').filter(Boolean).map((p) => <p key={p}>{p}</p>)}
          <dl className="grid grid-cols-3 gap-4 pt-6">
            {stats.map(([value, label]) => (
              <div key={label}><dt className="font-display text-4xl font-semibold text-ink">{value}</dt><dd className="mt-1 text-sm">{label}</dd></div>
            ))}
          </dl>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden rounded-3xl"><Photo src={site.about_image_url} alt="Glass cabins at Work2Gather" sizes="(max-width: 1024px) 100vw, 50vw" /></div>
      </section>
      <section className="wrap pb-20">
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {amenities.map((a) => <li key={a.id} className="card flex items-center gap-3 rounded-xl p-4 text-sm font-medium"><Icon name={a.icon} className="size-5 text-accent-dark" />{a.name}</li>)}
        </ul>
      </section>
      <CtaBand />
    </>
  );
}
