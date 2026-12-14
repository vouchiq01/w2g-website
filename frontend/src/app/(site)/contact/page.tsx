import { Suspense } from 'react';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { getSite } from '@/lib/api';
import { pageMeta, breadcrumbs } from '@/lib/seo';
import { telHref, waHref } from '@/lib/format';
import { JsonLd, PageHero } from '@/components/ui';
import { EnquiryForm } from '@/components/EnquiryForm';

export const generateMetadata = () =>
  pageMeta({ title: 'Contact Work2Gather | Book a Coworking Tour in Bangalore', description: 'Call, WhatsApp or send us a message to book a tour of our coworking spaces in Bengaluru.', path: '/contact' });

export default async function Contact() {
  const { site, locations, pages } = await getSite();
  return (
    <>
      <JsonLd data={breadcrumbs([['Contact', '/contact']])} />
      <PageHero eyebrow="Contact" title="Let’s find your spot" lead="Ask a question, plan a visit or get a quote for your team." />
      <section className="wrap section grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-4">
          {[
            { Icon: Phone, title: 'Call us', value: site.phone, href: telHref(site.phone) },
            { Icon: MessageCircle, title: 'WhatsApp', value: 'Chat with our team', href: waHref(site.whatsapp) },
            { Icon: Mail, title: 'Email', value: site.email, href: `mailto:${site.email}` },
          ].map(({ Icon, title, value, href }) => (
            <a key={title} href={href} className="card flex items-center gap-4 p-5 hover:border-ink">
              <span className="rounded-xl bg-accent/40 p-3 text-accent-dark"><Icon aria-hidden /></span>
              <span><span className="block text-xs font-medium uppercase tracking-wider text-muted">{title}</span><span className="font-medium">{value}</span></span>
            </a>
          ))}
          <div className="card p-5 text-sm">
            <p className="font-display text-lg font-semibold">Our centres</p>
            {locations.map((l) => <p key={l.id} className="mt-3"><b>{l.name}</b><span className="block text-muted">{l.address} {l.pincode}</span></p>)}
          </div>
        </div>
        <Suspense fallback={<div className="card min-h-96" />}>
          <EnquiryForm locations={locations.map(({ id, name }) => ({ id, name }))} interests={pages.filter((p) => p.type === 'solution').map((p) => p.title)} />
        </Suspense>
      </section>
    </>
  );
}
