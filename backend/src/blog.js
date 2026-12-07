// Automatic blog writer using the OpenAI API.
import { config } from './config.js';
import { query, one, insert } from './db.js';
import { getSetting } from './booking.js';
import { revalidateSite } from './revalidate.js';
import { HttpError, slugify } from './util.js';

// Rotated so consecutive posts never cover the same ground.
const ANGLES = [
  'a practical how-to for freelancers',
  'a guide for early-stage founders choosing office space',
  'productivity habits for remote employees',
  'a local guide to working around Kasturi Nagar and east Bengaluru',
  'running meetings, interviews and trainings well',
  'virtual office and business address basics for small companies',
  'managed offices and scaling a team without heavy capital spend',
  'community, networking and collaboration in shared offices',
  'a comparison that helps someone decide between two ways of working',
  'a checklist article',
];

const words = (s) => new Set(String(s).toLowerCase().match(/[a-z0-9]+/g)?.filter((w) => w.length > 3) || []);
export function tooSimilar(title, others) {
  const a = words(title);
  if (!a.size) return true;
  return others.some((other) => {
    const b = words(other);
    const shared = [...a].filter((w) => b.has(w)).length;
    return shared / (a.size + b.size - shared) > 0.6;
  });
}

async function askModel(messages) {
  const res = await fetch(`${config.openaiBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.openaiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: config.openaiModel, messages, response_format: { type: 'json_object' } }),
    signal: AbortSignal.timeout(120000),
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new HttpError(502, `OpenAI request failed (${res.status}): ${detail.error?.message || 'unknown error'}`);
  }
  const data = await res.json();
  try {
    return JSON.parse(data.choices[0].message.content);
  } catch {
    throw new HttpError(502, 'OpenAI returned an unreadable article. Try again.');
  }
}

async function facts() {
  const site = await getSetting('site');
  const locations = await query('select name, area from locations where active order by sort');
  const plans = await query("select p.name, p.price, p.billing_unit, b.name as brand from plans p left join brands b on b.id = p.brand_id where p.active and p.price_confirmed order by p.sort");
  return [
    `Business: ${site.name}, ${site.tagline}.`,
    `Centres: ${locations.map((l) => `${l.name} (${l.area})`).join('; ')}.`,
    plans.length ? `Confirmed prices: ${plans.map((p) => `${p.brand || ''} ${p.name} ₹${p.price} per ${p.billing_unit}`.trim()).join('; ')}.` : '',
  ].filter(Boolean).join('\n');
}

async function writePost() {
  const settings = await getSetting('blog');
  const recent = (await query('select title from posts order by created_at desc limit 80')).map((p) => p.title);
  const queued = await one('select * from blog_topics where not used order by sort, id limit 1');
  const aiCount = (await one("select count(*)::int as n from posts where source = 'ai'")).n;
  const brief = queued
    ? `Write about this topic: ${queued.topic}. ${queued.notes}`
    : `Choose a fresh, specific topic. This one should be ${ANGLES[aiCount % ANGLES.length]}.`;

  const messages = [
    {
      role: 'system',
      content: `You write blog articles for a coworking business in Bengaluru. Tone: ${settings.tone || 'friendly and practical'}.
Rules: Only state facts about the business that appear in the facts below. Never invent prices, offers, statistics, awards, quotes or customer stories. 700-1000 words. Markdown with ## subheadings, no H1, no HTML, no links. Mention the business naturally once or twice and end with a short invitation to visit.
Reply with JSON: {"title": string (max 65 chars), "excerpt": string (max 160 chars), "content": string, "seo_title": string, "seo_description": string (max 155 chars), "tags": string[] (3-5)}.

Facts:
${await facts()}`,
    },
    { role: 'user', content: `${brief}\n\nDo not repeat or closely rephrase any of these existing titles:\n- ${recent.join('\n- ') || '(none)'}` },
  ];

  let article = await askModel(messages);
  if (tooSimilar(article.title, recent)) {
    messages.push({ role: 'assistant', content: JSON.stringify({ title: article.title }) }, { role: 'user', content: 'That title is too close to an existing one. Pick a clearly different angle and rewrite.' });
    article = await askModel(messages);
  }
  if (!article.title || String(article.content || '').length < 800) throw new HttpError(502, 'The generated article was too short. Try again.');

  let slug = slugify(article.title);
  if (await one('select id from posts where slug = $1', [slug])) slug = `${slug}-${Date.now().toString(36)}`;
  const cover = await one(
    `select image_url from gallery where active
     order by (select count(*) from posts where cover_url = gallery.image_url), random() limit 1`,
  );
  const publish = settings.auto_publish !== false;
  const post = await insert('posts', {
    slug,
    title: String(article.title).slice(0, 140),
    excerpt: String(article.excerpt || '').slice(0, 300),
    content: String(article.content),
    cover_url: cover?.image_url || '',
    tags: (Array.isArray(article.tags) ? article.tags : []).map(String).slice(0, 6),
    seo_title: String(article.seo_title || '').slice(0, 140),
    seo_description: String(article.seo_description || '').slice(0, 300),
    status: publish ? 'published' : 'draft',
    source: 'ai',
    published_at: publish ? new Date().toISOString() : null,
  });
  if (queued) await query('update blog_topics set used = true where id = $1', [queued.id]);
  if (publish) revalidateSite();
  return post;
}

let running = false;

export async function runAutoBlog({ force = false } = {}) {
  if (!config.openaiKey) {
    if (force) throw new HttpError(503, 'Add OPENAI_API_KEY on the server to generate articles.');
    return { skipped: 'no api key' };
  }
  if (running) {
    if (force) throw new HttpError(409, 'An article is already being written.');
    return { skipped: 'already running' };
  }
  running = true;
  try {
    if (!force) {
      const settings = await getSetting('blog');
      if (!settings.enabled) return { skipped: 'turned off' };
      const last = await one("select created_at from posts where source = 'ai' order by created_at desc limit 1");
      // Two hours of slack so a daily scheduler does not drift by a day.
      const wait = (Math.max(1, Number(settings.every_days) || 2) * 24 - 2) * 3600 * 1000;
      if (last && Date.now() - new Date(last.created_at).getTime() < wait) return { skipped: 'not due yet' };
    }
    return { post: await writePost() };
  } finally {
    running = false;
  }
}
