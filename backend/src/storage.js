import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config, root } from './config.js';
import { query, one, insert } from './db.js';
import { HttpError, bad, slugify } from './util.js';

export const uploadDir = path.join(root, 'uploads');
const MAX_BYTES = 8 * 1024 * 1024;

export const storageReady = () => Boolean(config.supabaseUrl && config.supabaseKey);

// Trust the bytes, not the file name. SVG is deliberately not accepted.
export function sniffImage(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: 'jpg', type: 'image/jpeg' };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', type: 'image/png' };
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return { ext: 'webp', type: 'image/webp' };
  if (buf.toString('ascii', 0, 4) === 'GIF8') return { ext: 'gif', type: 'image/gif' };
  if (buf.toString('ascii', 4, 12) === 'ftypavif') return { ext: 'avif', type: 'image/avif' };
  return null;
}

const authHeaders = () => ({ Authorization: `Bearer ${config.supabaseKey}`, apikey: config.supabaseKey });

export async function ensureBucket() {
  if (!storageReady()) return;
  const res = await fetch(`${config.supabaseUrl}/storage/v1/bucket`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: config.bucket, name: config.bucket, public: true }),
  });
  if (!res.ok) {
    const text = await res.text();
    if (!/exists|duplicate/i.test(text)) console.warn('Could not create storage bucket:', text);
  }
}

export async function saveImage(buffer, originalName, baseUrl) {
  if (buffer.length > MAX_BYTES) throw bad('Photos must be under 8 MB.');
  const kind = sniffImage(buffer);
  if (!kind) throw bad('Please upload a JPG, PNG, WebP, GIF or AVIF photo.');
  const stem = slugify(path.parse(originalName || 'photo').name).slice(0, 40);
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${stem}.${kind.ext}`;

  let url;
  if (storageReady()) {
    const res = await fetch(`${config.supabaseUrl}/storage/v1/object/${config.bucket}/${name}`, {
      method: 'POST',
      headers: { ...authHeaders(), 'Content-Type': kind.type, 'Cache-Control': 'max-age=31536000' },
      body: buffer,
    });
    if (!res.ok) throw new HttpError(502, `Storage upload failed: ${await res.text()}`);
    url = `${config.supabaseUrl}/storage/v1/object/public/${config.bucket}/${name}`;
  } else {
    if (config.isProd) throw new HttpError(503, 'Photo storage is not set up. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
    fs.mkdirSync(uploadDir, { recursive: true });
    fs.writeFileSync(path.join(uploadDir, name), buffer);
    url = `${baseUrl}/uploads/${name}`;
  }
  return insert('media', { url, path: name, filename: originalName || name, size: buffer.length });
}

export async function deleteMedia(id) {
  const item = await one('select * from media where id = $1', [id]);
  if (!item) return;
  if (storageReady() && item.url.startsWith(config.supabaseUrl)) {
    await fetch(`${config.supabaseUrl}/storage/v1/object/${config.bucket}/${item.path}`, { method: 'DELETE', headers: authHeaders() });
  } else {
    fs.rmSync(path.join(uploadDir, path.basename(item.path)), { force: true });
  }
  await query('delete from media where id = $1', [id]);
}

// Copies photos still hosted on the old website into our own storage, so the old
// site can be switched off. Only that one host is ever fetched.
const OLD_SITE = 'https://work2gather.in/wp-content/uploads/';
const IMAGE_COLUMNS = [
  ['brands', 'image_url'], ['locations', 'image_url'], ['offers', 'image_url'], ['gallery', 'image_url'],
  ['testimonials', 'image_url'], ['clients', 'logo_url'], ['posts', 'cover_url'], ['pages', 'image_url'],
];

export async function importOldSitePhotos(baseUrl) {
  const copied = new Map();
  let failed = 0;
  const copy = async (url) => {
    if (copied.has(url)) return copied.get(url);
    try {
      const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const media = await saveImage(Buffer.from(await res.arrayBuffer()), url.split('/').pop(), baseUrl);
      copied.set(url, media.url);
    } catch (err) {
      if (err.status === 503) throw err;
      console.warn('Could not copy', url, err.message);
      failed += 1;
      copied.set(url, url);
    }
    return copied.get(url);
  };

  for (const [table, column] of IMAGE_COLUMNS) {
    const rows = await query(`select id, ${column} as url from ${table} where ${column} like $1`, [`${OLD_SITE}%`]);
    for (const row of rows) await query(`update ${table} set ${column} = $1 where id = $2`, [await copy(row.url), row.id]);
  }
  const site = (await one("select value from settings where key = 'site'"))?.value;
  if (site) {
    for (const key of ['logo_url', 'hero_image_url', 'about_image_url']) {
      if (site[key]?.startsWith(OLD_SITE)) site[key] = await copy(site[key]);
    }
    await query("update settings set value = $1 where key = 'site'", [JSON.stringify(site)]);
  }
  return { copied: [...copied].filter(([from, to]) => from !== to).length, failed };
}
