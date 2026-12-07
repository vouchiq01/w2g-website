// Every content type the owner can edit is described here once.
// The API validates against it and the admin panel builds its forms from it.
import { bad, slugify, isDate } from './util.js';

const KINDS = [
  ['day_pass', 'Day pass'], ['hot_desk', 'Hot desk'], ['dedicated_desk', 'Dedicated desk'], ['private_cabin', 'Private cabin'],
  ['manager_cabin', 'Manager cabin'], ['meeting_room', 'Meeting room'], ['virtual_office', 'Virtual office'], ['managed_office', 'Managed office'],
];
const ICONS = ['check', 'wifi', 'coffee', 'zap', 'presentation', 'printer', 'lock', 'utensils', 'car', 'package', 'shield', 'user', 'droplet'];

const f = (name, label, type = 'text', extra = {}) => ({ name, label, type, ...extra });
const choice = (name, label, options, extra) => f(name, label, 'select', { options, ...extra });
const sort = f('sort', 'Display order', 'number', { default: 0 });
const active = f('active', 'Visible on website', 'boolean', { default: true });
const slug = (from) => f('slug', 'URL name', 'slug', { from, help: 'Used in the web address. Leave empty to generate.' });
const brand = (help) => f('brand_id', 'Brand', 'ref', { ref: 'brands', help });
const location = f('location_id', 'Centre', 'ref', { ref: 'locations' });

export const resources = {
  brands: {
    label: 'Brands', singular: 'brand', title: 'name', columns: ['name', 'tagline', 'active'],
    fields: [
      f('name', 'Name', 'text', { required: true }), slug('name'), f('tagline', 'Tagline'), f('description', 'Description', 'textarea'),
      choice('accent', 'Colour style', [['gold', 'Gold'], ['platinum', 'Platinum']], { default: 'gold' }),
      f('image_url', 'Photo', 'image'), f('features', 'Highlights (one per line)', 'list'), sort, active,
    ],
  },
  locations: {
    label: 'Centres', singular: 'centre', title: 'name', columns: ['name', 'area', 'brand_id', 'active'],
    fields: [
      f('name', 'Centre name', 'text', { required: true }), slug('name'), brand(), f('area', 'Area', 'text', { required: true }),
      f('city', 'City', 'text', { default: 'Bengaluru' }), f('address', 'Address', 'textarea'), f('pincode', 'PIN code'),
      f('phone', 'Phone'), f('map_query', 'Google Maps search text', 'text', { help: 'What you would type into Google Maps.' }),
      f('description', 'Description', 'textarea'), f('image_url', 'Photo', 'image'),
      f('seo_title', 'Google title'), f('seo_description', 'Google description', 'textarea'), sort, active,
    ],
  },
  plans: {
    label: 'Plans & rates', singular: 'plan', title: 'name', columns: ['name', 'brand_id', 'price', 'billing_unit', 'price_confirmed', 'active'],
    fields: [
      f('name', 'Plan name', 'text', { required: true }), slug('name'), brand('Leave empty to offer at every centre.'),
      choice('kind', 'Type', KINDS, { required: true }),
      choice('billing_unit', 'Charged per', [['day', 'Day'], ['hour', 'Hour'], ['month', 'Month'], ['year', 'Year'], ['quote', 'On request']], { required: true }),
      f('price', 'Price (₹)', 'number', { default: 0 }), f('original_price', 'Struck-through price (₹)', 'number', { nullable: true }),
      f('description', 'Short description', 'textarea'), f('features', 'What is included (one per line)', 'list'),
      f('price_confirmed', 'I have checked this price', 'boolean', { default: false }),
      f('featured', 'Highlight this plan', 'boolean', { default: false }), sort, active,
    ],
  },
  inventory: {
    label: 'Seat capacity', singular: 'capacity row', title: 'pool', columns: ['location_id', 'pool', 'units'], order: 'location_id, pool',
    fields: [
      { ...location, required: true },
      choice('pool', 'Capacity type', [['flex', 'Open seats (day pass + hot desk)'], ['dedicated', 'Dedicated desks'], ['cabin', 'Private cabin seats'], ['manager', 'Manager cabins'], ['meeting', 'Meeting rooms']], { required: true }),
      f('units', 'How many', 'number', { required: true, integer: true }),
    ],
  },
  offers: {
    label: 'Offers', singular: 'offer', title: 'title', columns: ['title', 'code', 'show_banner', 'valid_to', 'active'],
    fields: [
      f('title', 'Title', 'text', { required: true }), slug('title'), f('subtitle', 'Subtitle'), f('description', 'Details', 'textarea'),
      f('badge', 'Small badge text'), f('code', 'Offer code', 'text', { help: 'Leave empty to apply the discount automatically.' }),
      choice('discount_type', 'Discount', [['none', 'Announcement only'], ['percent', 'Percent off'], ['flat', 'Rupees off']], { default: 'none' }),
      f('discount_value', 'Discount value', 'number', { default: 0 }),
      choice('kind', 'Applies to', [['', 'All plans'], ...KINDS], { default: '' }),
      f('valid_from', 'Starts on', 'date', { nullable: true }), f('valid_to', 'Ends on', 'date', { nullable: true }),
      f('image_url', 'Photo', 'image'), f('show_banner', 'Show in the top banner', 'boolean', { default: false }), sort, active,
    ],
  },
  gallery: {
    label: 'Gallery photos', singular: 'photo', title: 'caption', columns: ['image_url', 'caption', 'category', 'active'],
    fields: [
      f('image_url', 'Photo', 'image', { required: true }), f('caption', 'Caption'),
      choice('category', 'Category', [['workspace', 'Workspace'], ['cabins', 'Cabins'], ['meeting', 'Meeting rooms'], ['interiors', 'Interiors'], ['events', 'Events']], { default: 'workspace' }),
      location, sort, active,
    ],
  },
  amenities: {
    label: 'Amenities', singular: 'amenity', title: 'name', columns: ['name', 'icon', 'active'],
    fields: [f('name', 'Name', 'text', { required: true }), choice('icon', 'Icon', ICONS.map((i) => [i, i]), { default: 'check' }), f('description', 'Description'), sort, active],
  },
  testimonials: {
    label: 'Testimonials', singular: 'testimonial', title: 'name', columns: ['name', 'role', 'rating', 'active'],
    fields: [f('name', 'Name', 'text', { required: true }), f('role', 'Role / company'), f('quote', 'What they said', 'textarea', { required: true }), f('image_url', 'Photo', 'image'), f('rating', 'Stars (1-5)', 'number', { default: 5, integer: true }), sort, active],
  },
  clients: {
    label: 'Client logos', singular: 'client', title: 'name', columns: ['logo_url', 'name', 'active'],
    fields: [f('name', 'Name', 'text', { required: true }), f('logo_url', 'Logo', 'image'), sort, active],
  },
  faqs: {
    label: 'FAQs', singular: 'question', title: 'question', columns: ['question', 'active'],
    fields: [f('question', 'Question', 'text', { required: true }), f('answer', 'Answer', 'textarea', { required: true }), sort, active],
  },
  pages: {
    label: 'Service & legal pages', singular: 'page', title: 'title', columns: ['title', 'type', 'slug', 'active'],
    fields: [
      f('title', 'Menu name', 'text', { required: true }), slug('title'),
      choice('type', 'Page type', [['solution', 'Service page'], ['legal', 'Privacy / terms']], { default: 'solution' }),
      f('headline', 'Headline'), f('summary', 'Summary', 'textarea'), f('body', 'Page text (Markdown)', 'markdown'),
      f('image_url', 'Photo', 'image'), f('plan_kinds', 'Plan types to show (one per line, e.g. day_pass)', 'list'),
      f('seo_title', 'Google title'), f('seo_description', 'Google description', 'textarea'), sort, active,
    ],
  },
  posts: {
    label: 'Blog posts', singular: 'post', title: 'title', columns: ['title', 'status', 'source', 'published_at'], order: 'created_at desc',
    fields: [
      f('title', 'Title', 'text', { required: true }), slug('title'), f('excerpt', 'Summary', 'textarea'),
      f('content', 'Article (Markdown)', 'markdown', { required: true }), f('cover_url', 'Cover photo', 'image'),
      f('tags', 'Tags (one per line)', 'list'), f('seo_title', 'Google title'), f('seo_description', 'Google description', 'textarea'),
      choice('status', 'Status', [['draft', 'Draft'], ['published', 'Published']], { default: 'draft' }),
    ],
  },
  blog_topics: {
    label: 'Blog topic queue', singular: 'topic', title: 'topic', columns: ['topic', 'used'],
    fields: [f('topic', 'Topic', 'text', { required: true }), f('notes', 'Notes for the writer', 'textarea'), f('used', 'Already written', 'boolean', { default: false }), sort],
  },
};

const isUrl = (v) => /^https?:\/\/[^\s"'<>]+$/i.test(v) || /^\/[^/\s"'<>][^\s"'<>]*$/.test(v);

// Turns an untrusted body into column values. With partial=true only supplied keys are returned.
export function clean(def, body, { partial = false } = {}) {
  const out = {};
  for (const field of def.fields) {
    const { name, type, label } = field;
    let v = body[name];
    if (v === undefined) {
      if (partial) continue;
      v = field.default;
    }
    if (type === 'slug') {
      const base = v || body[field.from];
      if (base) out[name] = slugify(base);
      continue;
    }
    if (type === 'boolean') { out[name] = v === true || v === 'true'; continue; }

    const empty = v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);
    if (empty && field.required) throw bad(`${label} is required.`);

    if (type === 'number') {
      if (empty) { out[name] = field.nullable ? null : field.default ?? 0; continue; }
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0 || n > 1e8 || (field.integer && !Number.isInteger(n))) throw bad(`${label} must be a valid number.`);
      out[name] = n;
    } else if (type === 'ref') {
      if (empty) { out[name] = null; continue; }
      if (!Number.isInteger(Number(v))) throw bad(`${label} is invalid.`);
      out[name] = Number(v);
    } else if (type === 'date') {
      if (empty) { out[name] = null; continue; }
      if (!isDate(v)) throw bad(`${label} must be a date.`);
      out[name] = v;
    } else if (type === 'list') {
      const list = Array.isArray(v) ? v : String(v || '').split('\n');
      out[name] = list.map((s) => String(s).trim().slice(0, 300)).filter(Boolean).slice(0, 40);
    } else if (type === 'select') {
      const value = v ?? '';
      if (value === '' && !field.options.some(([o]) => o === '')) { if (field.required) throw bad(`${label} is required.`); out[name] = field.default ?? ''; continue; }
      if (!field.options.some(([o]) => o === value)) throw bad(`${label} has an invalid value.`);
      out[name] = value;
    } else {
      const s = String(v ?? '').slice(0, type === 'markdown' ? 60000 : 3000);
      if (type === 'image' && s && !isUrl(s)) throw bad(`${label} must be an uploaded photo or a web address.`);
      out[name] = s.trim();
    }
  }
  return out;
}
