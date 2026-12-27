import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { config, root } from './config.js';
import { one, tx, insert } from './db.js';

const UPLOADS = 'https://work2gather.in/wp-content/uploads/';

export const loadContent = () => JSON.parse(fs.readFileSync(path.join(root, 'seed', 'content.json'), 'utf8'));

// Fills an empty database with the starting content. Never overwrites admin edits.
export async function seedIfEmpty() {
  const content = loadContent();
  for (const [key, value] of Object.entries(content.settings)) {
    await one('insert into settings (key, value) values ($1, $2) on conflict (key) do nothing returning key', [key, JSON.stringify(value)]);
  }
  if (await one('select id from brands limit 1')) return false;

  await tx(async (q) => {
    const brands = {};
    for (const b of content.brands) brands[b.slug] = (await insert('brands', b, q)).id;

    for (const { brand, inventory, ...loc } of content.locations) {
      const row = await insert('locations', {
        ...loc,
        brand_id: brands[brand],
        seo_title: `Coworking Space in ${loc.area}, Bangalore | Work2Gather ${loc.name}`,
        seo_description: `${loc.description} Day passes, desks, cabins and meeting rooms at ${loc.address}.`.slice(0, 300),
      }, q);
      for (const [pool, units] of Object.entries(inventory)) await insert('inventory', { location_id: row.id, pool, units }, q);
    }

    for (const { brand, ...plan } of content.plans) await insert('plans', { ...plan, brand_id: brand ? brands[brand] : null }, q);
    for (const offer of content.offers) await insert('offers', offer, q);
    for (const [i, page] of content.pages.entries()) await insert('pages', { ...page, sort: i }, q);
    for (const [i, a] of content.amenities.entries()) await insert('amenities', { ...a, sort: i }, q);
    for (const [i, [file, caption, category]] of content.gallery.entries()) {
      await insert('gallery', { image_url: file.startsWith('/') ? file : UPLOADS + file, caption, category, sort: i }, q);
    }
    for (const [i, t] of content.testimonials.entries()) await insert('testimonials', { ...t, sort: i }, q);
    for (const [i, [name, file]] of content.clients.entries()) {
      await insert('clients', { name, logo_url: `${UPLOADS}2023/12/${file}`, sort: i }, q);
    }
    for (const [i, f] of content.faqs.entries()) await insert('faqs', { ...f, sort: i }, q);
    for (const p of content.posts) {
      await insert('posts', { ...p, status: 'published', published_at: new Date().toISOString() }, q);
    }
    for (const [i, topic] of content.blog_topics.entries()) await insert('blog_topics', { topic, sort: i }, q);
  });
  return true;
}

export async function ensureAdmin() {
  if (await one('select id from admins limit 1')) return;
  let { adminEmail: email, adminPassword: password } = config;
  if (!email || !password) {
    if (config.isProd) {
      console.warn('No admin account yet. Set ADMIN_EMAIL and ADMIN_PASSWORD, then restart.');
      return;
    }
    email = 'admin@w2g.test';
    password = 'local-admin-123';
    console.log(`Local development admin: ${email} / ${password}`);
  }
  if (password.length < 8) {
    console.warn('ADMIN_PASSWORD must be at least 8 characters. No admin created.');
    return;
  }
  await insert('admins', { email, name: 'Owner', role: 'owner', password_hash: await bcrypt.hash(password, 12) });
}
