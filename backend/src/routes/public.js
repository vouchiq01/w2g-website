import { Router } from 'express';
import crypto from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config.js';
import { query, one, insert } from '../db.js';
import { buildQuote, createBooking, remaining, needed, getSetting, dayPassAvailability } from '../booking.js';
import { runAutoBlog } from '../blog.js';
import { HttpError, bad, todayIST } from '../util.js';

export const publicRouter = Router();

const limiter = (limit, windowMinutes, message) =>
  rateLimit({ windowMs: windowMinutes * 60000, limit, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: message } });
const submitLimit = limiter(12, 15, 'Too many requests. Please wait a few minutes or call us.');
const lookupLimit = limiter(20, 15, 'Too many attempts. Please wait a few minutes.');

const parse = (schema, body) => {
  const result = schema.safeParse(body || {});
  if (!result.success) throw bad(result.error.issues[0].message);
  return result.data;
};

const text = (max) => z.string().trim().max(max).optional().default('');
const person = {
  name: z.string({ error: 'Please enter your name.' }).trim().min(2, 'Please enter your name.').max(80),
  phone: z.string({ error: 'Please enter your phone number.' }).trim().regex(/^\+?[\d\s-]{10,16}$/, 'Please enter a valid phone number.'),
  email: z.union([z.literal(''), z.email('Please enter a valid email.').max(120)]).optional().default(''),
  company: text(120),
  visitor_id: text(64),
};
const slot = {
  plan_id: z.coerce.number().int().positive('Please choose a plan.'),
  location_id: z.coerce.number().int().positive('Please choose a centre.'),
  start_date: z.string(),
  start_time: text(5),
  quantity: z.coerce.number().int().default(1),
  seats: z.coerce.number().int().default(1),
  offer_code: text(30),
};

publicRouter.get('/site', async (req, res) => {
  const today = todayIST();
  const [settings, brands, locations, plans, offers, amenities, gallery, testimonials, clients, faqs, pages] = await Promise.all([
    query("select key, value from settings where key in ('site','booking')"),
    query('select * from brands where active order by sort, id'),
    query('select * from locations where active order by sort, id'),
    query('select * from plans where active order by sort, id'),
    query('select * from offers where active and (valid_from is null or valid_from <= $1) and (valid_to is null or valid_to >= $1) order by sort, id', [today]),
    query('select * from amenities where active order by sort, id'),
    query('select * from gallery where active order by sort, id'),
    query('select * from testimonials where active order by sort, id'),
    query('select * from clients where active order by sort, id'),
    query('select * from faqs where active order by sort, id'),
    query('select * from pages where active order by sort, id'),
  ]);
  res.set('Cache-Control', 'public, max-age=30');
  res.json({
    ...Object.fromEntries(settings.map((s) => [s.key, s.value])),
    brands, locations,
    plans: plans.map(({ price_confirmed, ...p }) => p),
    offers, amenities, gallery, testimonials, clients, faqs, pages,
  });
});

publicRouter.get('/posts', async (req, res) => {
  res.json(await query(
    "select slug, title, excerpt, cover_url, tags, published_at, updated_at from posts where status = 'published' order by published_at desc limit 500",
  ));
});

publicRouter.get('/posts/:slug', async (req, res) => {
  const post = await one("select * from posts where slug = $1 and status = 'published'", [req.params.slug]);
  if (!post) throw new HttpError(404, 'Article not found.');
  res.json(post);
});

publicRouter.post('/quote', async (req, res) => {
  const input = parse(z.object(slot), req.body);
  const { quote } = await buildQuote(input);
  const left = await remaining(quote);
  res.json({ ...quote, remaining: left, available: left === null || left >= needed(quote) });
});

publicRouter.get('/availability/day-pass', async (req, res) => {
  const date = typeof req.query.date === 'string' && req.query.date ? req.query.date.slice(0, 10) : todayIST();
  res.set('Cache-Control', 'no-store');
  res.json(await dayPassAvailability(date));
});

publicRouter.post('/bookings', submitLimit, async (req, res) => {
  const input = parse(z.object({ ...slot, ...person, notes: text(1000), website: text(200) }), req.body);
  if (input.website) throw bad('Could not submit.'); // hidden field only bots fill in
  const booking = await createBooking(input);
  if (input.visitor_id) {
    await insert('events', { visitor_id: input.visitor_id, type: 'booking_completed', path: '/book', label: booking.reference });
  }
  res.status(201).json(summary(booking, await one('select * from locations where id = $1', [booking.location_id])));
});

const summary = (b, location) => ({
  reference: b.reference, status: b.status, payment_status: b.payment_status, plan_name: b.plan_name,
  billing_unit: b.billing_unit, start_date: b.start_date, end_date: b.end_date, start_time: b.start_time, end_time: b.end_time,
  seats: b.seats, quantity: b.quantity, amount: b.amount, name: b.name,
  location: location ? { name: location.name, area: location.area, address: location.address, map_query: location.map_query } : null,
  can_cancel: ['pending', 'confirmed'].includes(b.status) && b.start_date > todayIST(),
});

const digits = (s) => String(s || '').replace(/\D/g, '').slice(-10);

async function findOwnBooking(body) {
  const { reference, phone } = parse(z.object({ reference: z.string().trim().max(20), phone: z.string().trim().max(20) }), body);
  const booking = await one('select * from bookings where reference = $1', [reference.toUpperCase()]);
  if (!booking || digits(booking.phone) !== digits(phone)) throw new HttpError(404, 'No booking matches that reference and phone number.');
  return booking;
}

publicRouter.post('/bookings/lookup', lookupLimit, async (req, res) => {
  const booking = await findOwnBooking(req.body);
  res.json(summary(booking, await one('select * from locations where id = $1', [booking.location_id])));
});

publicRouter.post('/bookings/cancel', lookupLimit, async (req, res) => {
  const booking = await findOwnBooking(req.body);
  const location = await one('select * from locations where id = $1', [booking.location_id]);
  if (!summary(booking, location).can_cancel) throw bad('This booking can no longer be cancelled online. Please call us.');
  const updated = await one("update bookings set status = 'cancelled', updated_at = now() where id = $1 returning *", [booking.id]);
  res.json(summary(updated, location));
});

publicRouter.post('/enquiries', submitLimit, async (req, res) => {
  const input = parse(z.object({
    ...person,
    seats: z.coerce.number().int().min(1).max(1000).optional().catch(undefined),
    interest: text(80),
    location_id: z.coerce.number().int().positive().optional().catch(undefined),
    message: text(2000),
    website: text(200),
  }), req.body);
  if (input.website) throw bad('Could not submit.');
  const { website, ...data } = input;
  const location = data.location_id ? await one('select id from locations where id = $1', [data.location_id]) : null;
  await insert('enquiries', { ...data, location_id: location?.id ?? null, seats: data.seats ?? null });
  if (data.visitor_id) await insert('events', { visitor_id: data.visitor_id, type: 'enquiry', path: '/contact', label: data.interest });
  res.status(201).json({ ok: true });
});

publicRouter.get('/booking-settings', async (req, res) => res.json(await getSetting('booking')));

// Called by the scheduled GitHub Action (which also wakes a sleeping server).
publicRouter.post('/cron/blog', async (req, res) => {
  const given = Buffer.from(String(req.headers['x-cron-secret'] || ''));
  const expected = Buffer.from(config.cronSecret);
  if (!config.cronSecret || given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    throw new HttpError(401, 'Not allowed.');
  }
  const result = await runAutoBlog();
  res.json(result.post ? { created: result.post.slug } : result);
});
