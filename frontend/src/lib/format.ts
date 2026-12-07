import type { Plan } from './types';

export const rupees = (n: number) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const PER_SEAT = new Set(['day_pass', 'hot_desk', 'dedicated_desk', 'private_cabin']);

export const priceSuffix = (p: Plan) =>
  p.billing_unit === 'quote' ? '' : p.kind === 'private_cabin' ? '/seat/month' : `/${p.billing_unit}`;

export const niceDate = (d: string) =>
  new Date(`${d.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const todayIST = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

export const waHref = (number: string, text = 'Hi Work2Gather, I would like to know more.') =>
  `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

export const mapEmbed = (q: string) => `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=16&output=embed`;
export const mapLink = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
