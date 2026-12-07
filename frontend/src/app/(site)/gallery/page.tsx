import { getSite } from '@/lib/api';
import { pageMeta, breadcrumbs } from '@/lib/seo';
import { CtaBand, JsonLd, PageHero } from '@/components/ui';
import { GalleryGrid } from '@/components/GalleryGrid';

export const generateMetadata = () =>
  pageMeta({ title: 'Photos of our Coworking Spaces in Bangalore | Work2Gather', description: 'See the desks, cabins, meeting rooms and interiors at Work2Gather centres in Bengaluru.', path: '/gallery' });

export default async function Gallery() {
  const { gallery } = await getSite();
  return (
    <>
      <JsonLd data={breadcrumbs([['Gallery', '/gallery']])} />
      <PageHero eyebrow="Gallery" title="Have a look around" lead="Photos from our centres." />
      <section className="wrap section"><GalleryGrid photos={gallery} /></section>
      <CtaBand />
    </>
  );
}
