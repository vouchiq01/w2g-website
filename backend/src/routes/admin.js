import { Router } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import { config } from '../config.js';
import { query, one, insert, update } from '../db.js';
import { login, requireAdmin, requireOwner, publicAdmin, signToken } from '../auth.js';
import { resources, clean } from '../resources.js';
import { createBooking, remaining, needed, getSetting } from '../booking.js';
import { saveImage, deleteMedia, importOldSitePhotos, storageReady } from '../storage.js';
import { runAutoBlog } from '../blog.js';
import { revalidateSite } from '../revalidate.js';
import { HttpError, bad, todayIST } from '../util.js';

export const adminRouter = Router();

const loginLimit = rateLimit({ windowMs: 15 * 60000, limit: 10, skipSuccessfulRequests: true, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many attempts. Try again in 15 minutes.' } });
adminRouter.post('/login', loginLimit, async (req, res) => res.json(await login(req.body?.email, req.body?.password)));

adminRouter.use(requireAdmin);

const id = (req) => {
  const n = Number(req.params.id);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(404, 'Not found.');
  return n;
};
const baseUrl = (req) => config.publicUrl || `${req.protocol}://${req.get('host')}`;
const checkPassword = (p) => {
  if (typeof p !== 'string' || p.length < 8 || p.length > 72) throw bad('Password must be 8 to 72 characters.');
  return p;
};

/* ---------- account and team ---------- */
adminRouter.get('/me', (req, res) => res.json(publicAdmin(req.admin)));

adminRouter.post('/password', async (req, res) => {
  const { current, next } = req.body || {};
  if (!(await bcrypt.compare(String(current || ''), req.admin.password_hash))) throw bad('Current password is wrong.');
  const hash = await bcrypt.hash(checkPassword(next), 12);
  // Bumping the version signs out every other session.
  const admin = await one('update admins set password_hash = $1, token_version = token_version + 1 where id = $2 returning *', [hash, req.admin.id]);
  res.json({ token: signToken(admin) });
});

adminRouter.get('/users', requireOwner, async (req, res) => res.json((await query('select * from admins order by id')).map(publicAdmin)));
adminRouter.post('/users', requireOwner, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw bad('Please enter a valid email.');
  if (await one('select id from admins where email = $1', [email])) throw bad('That email already has an account.');
  const user = await insert('admins', {
    email,
    name: String(req.body.name || '').slice(0, 80),
    role: req.body.role === 'owner' ? 'owner' : 'staff',
    password_hash: await bcrypt.hash(checkPassword(req.body.password), 12),
  });
  res.status(201).json(publicAdmin(user));
});
adminRouter.delete('/users/:id', requireOwner, async (req, res) => {
  if (id(req) === req.admin.id) throw bad('You cannot remove your own account.');
  await query('delete from admins where id = $1', [id(req)]);
  res.json({ ok: true });
});

/* ---------- dashboard ---------- */
adminRouter.get('/dashboard', async (req, res) => {
  const today = todayIST();
  const month = `${today.slice(0, 7)}-01`;
  const [counts, arrivals, recent, occupancy] = await Promise.all([
    one(`select
      (select count(*) from bookings where status = 'pending') as pending,
      (select count(*) from bookings where status in ('pending','confirmed') and start_date <= $1 and end_date >= $1) as active_today,
      (select coalesce(sum(amount),0) from bookings where status <> 'cancelled' and (created_at at time zone 'Asia/Kolkata') >= $2::date) as month_value,
      (select coalesce(sum(amount),0) from bookings where payment_status = 'paid' and (created_at at time zone 'Asia/Kolkata') >= $2::date) as month_paid,
      (select count(*) from enquiries where status = 'new') as new_enquiries,
      (select count(*) from visitors where last_seen > now() - interval '2 minutes') as live,
      (select count(distinct visitor_id) from events where type = 'pageview' and (created_at at time zone 'Asia/Kolkata') >= $1::date) as visitors_today,
      (select count(*) from plans where active and not price_confirmed and billing_unit <> 'quote') as unconfirmed_prices`, [today, month]),
    query(`select b.*, l.name as location_name from bookings b left join locations l on l.id = b.location_id
      where b.start_date = $1 and b.status in ('pending','confirmed') order by b.start_time, b.id`, [today]),
    query(`select b.*, l.name as location_name from bookings b left join locations l on l.id = b.location_id order by b.created_at desc limit 8`),
    query(`select l.name as location, i.pool, i.units,
        coalesce(sum(case when i.pool in ('meeting','manager') then case when b.id is null then 0 else 1 end else b.seats end), 0)::int as used
      from inventory i join locations l on l.id = i.location_id and l.active
      left join bookings b on b.location_id = i.location_id and b.pool = i.pool and b.status in ('pending','confirmed','completed')
        and b.start_date <= $1 and b.end_date >= $1
      group by l.sort, l.name, i.pool, i.units order by l.sort, i.pool`, [today]),
  ]);
  res.json({
    today, counts, arrivals, recent, occupancy,
    system: { openai: Boolean(config.openaiKey), storage: storageReady(), database: config.databaseUrl ? 'Supabase' : 'Local' },
  });
});

/* ---------- bookings ---------- */
const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled', 'no_show'];
const PAYMENTS = ['unpaid', 'paid', 'refunded'];

function bookingFilter(q) {
  const where = [];
  const params = [];
  const add = (sql, value) => { params.push(value); where.push(sql.replaceAll('?', `$${params.length}`)); };
  if (STATUSES.includes(q.status)) add('b.status = ?', q.status);
  if (Number(q.location_id)) add('b.location_id = ?', Number(q.location_id));
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.from)) add('b.end_date >= ?', q.from);
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.to)) add('b.start_date <= ?', q.to);
  if (q.search) add('(b.name ilike ? or b.phone ilike ? or b.email ilike ? or b.reference ilike ?)', `%${String(q.search).slice(0, 80)}%`);
  return { sql: where.length ? `where ${where.join(' and ')}` : '', params };
}
const bookingSelect = 'select b.*, l.name as location_name from bookings b left join locations l on l.id = b.location_id';

adminRouter.get('/bookings', async (req, res) => {
  const { sql, params } = bookingFilter(req.query);
  res.json(await query(`${bookingSelect} ${sql} order by b.created_at desc limit 500`, params));
});

adminRouter.get('/bookings.csv', async (req, res) => {
  const { sql, params } = bookingFilter(req.query);
  const rows = await query(`${bookingSelect} ${sql} order by b.start_date desc limit 10000`, params);
  const cols = ['reference', 'status', 'payment_status', 'payment_method', 'plan_name', 'location_name', 'start_date', 'end_date', 'start_time', 'end_time', 'seats', 'amount', 'discount', 'name', 'phone', 'email', 'company', 'notes', 'source', 'created_at'];
  const cell = (v) => {
    let s = v instanceof Date ? v.toISOString() : String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop spreadsheets treating input as formulas
    return `"${s.replaceAll('"', '""')}"`;
  };
  res.type('text/csv').attachment('w2g-bookings.csv').send([cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n'));
});

adminRouter.post('/bookings', async (req, res) => {
  const b = req.body || {};
  if (!String(b.name || '').trim() || !String(b.phone || '').trim()) throw bad('Name and phone are required.');
  if (b.status && !STATUSES.includes(b.status)) throw bad('Invalid status.');
  if (b.payment_status && !PAYMENTS.includes(b.payment_status)) throw bad('Invalid payment status.');
  res.status(201).json(await createBooking(b, { admin: true }));
});

adminRouter.patch('/bookings/:id', async (req, res) => {
  const current = await one('select * from bookings where id = $1', [id(req)]);
  if (!current) throw new HttpError(404, 'Booking not found.');
  const b = req.body || {};
  const data = {};
  if (b.status !== undefined) {
    if (!STATUSES.includes(b.status)) throw bad('Invalid status.');
    // Reviving a cancelled booking must not oversell the slot.
    if (current.status === 'cancelled' && b.status !== 'cancelled') {
      const left = await remaining(current, query, current.id);
      if (left !== null && left < needed(current)) throw new HttpError(409, 'That slot is now full.');
    }
    data.status = b.status;
  }
  if (b.payment_status !== undefined) {
    if (!PAYMENTS.includes(b.payment_status)) throw bad('Invalid payment status.');
    data.payment_status = b.payment_status;
  }
  for (const key of ['payment_method', 'admin_notes', 'name', 'phone', 'email', 'company']) {
    if (b[key] !== undefined) data[key] = String(b[key]).slice(0, 2000);
  }
  if (b.amount !== undefined) {
    const amount = Number(b.amount);
    if (!Number.isFinite(amount) || amount < 0) throw bad('Invalid amount.');
    data.amount = amount;
  }
  res.json(await update('bookings', current.id, { ...data, updated_at: new Date().toISOString() }));
});

adminRouter.delete('/bookings/:id', requireOwner, async (req, res) => {
  await query('delete from bookings where id = $1', [id(req)]);
  res.json({ ok: true });
});

/* ---------- enquiries ---------- */
adminRouter.get('/enquiries', async (req, res) => {
  res.json(await query('select e.*, l.name as location_name from enquiries e left join locations l on l.id = e.location_id order by e.created_at desc limit 500'));
});
adminRouter.patch('/enquiries/:id', async (req, res) => {
  const data = {};
  if (['new', 'contacted', 'converted', 'closed'].includes(req.body?.status)) data.status = req.body.status;
  if (req.body?.admin_notes !== undefined) data.admin_notes = String(req.body.admin_notes).slice(0, 2000);
  res.json(await update('enquiries', id(req), data));
});
adminRouter.delete('/enquiries/:id', async (req, res) => {
  await query('delete from enquiries where id = $1', [id(req)]);
  res.json({ ok: true });
});

/* ---------- analytics ---------- */
adminRouter.get('/analytics', async (req, res) => {
  const days = [1, 7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 7;
  const since = `((now() at time zone 'Asia/Kolkata')::date - ${days - 1})`;
  const inRange = `(e.created_at at time zone 'Asia/Kolkata') >= ${since}`;
  const [totals, daily, pages, referrers, devices, cities, clicks, funnel] = await Promise.all([
    one(`select count(*) filter (where type='pageview') as pageviews, count(distinct visitor_id) as visitors,
          count(distinct session_id) filter (where type='pageview') as sessions from events e where ${inRange}`),
    query(`select to_char(d, 'YYYY-MM-DD') as day,
          count(e.id) filter (where e.type='pageview')::int as pageviews, count(distinct e.visitor_id)::int as visitors
        from generate_series(${since}, (now() at time zone 'Asia/Kolkata')::date, interval '1 day') d
        left join events e on (e.created_at at time zone 'Asia/Kolkata')::date = d::date
        group by d order by d`),
    query(`select path as label, count(*)::int as value from events e where type='pageview' and ${inRange} group by path order by value desc limit 12`),
    query(`select case when v.utm_source <> '' then v.utm_source when v.referrer = '' then 'Direct'
            else regexp_replace(v.referrer, '^https?://(www\\.)?([^/]+).*$', '\\2') end as label, count(*)::int as value
        from visitors v where v.id in (select visitor_id from events e where ${inRange}) group by 1 order by value desc limit 10`),
    query(`select v.device || ' · ' || v.browser as label, count(*)::int as value from visitors v
        where v.id in (select visitor_id from events e where ${inRange}) group by 1 order by value desc limit 8`),
    query(`select case when v.city <> '' then v.city || ', ' || v.country else 'Unknown' end as label, count(*)::int as value from visitors v
        where v.id in (select visitor_id from events e where ${inRange}) group by 1 order by value desc limit 8`),
    query(`select label, count(*)::int as value from events e where type='click' and label <> '' and ${inRange} group by label order by value desc limit 12`),
    one(`select count(distinct visitor_id) as visited,
          count(distinct visitor_id) filter (where type='pageview' and path like '/book%') as opened_booking,
          count(distinct visitor_id) filter (where type='booking_started') as started,
          count(distinct visitor_id) filter (where type='booking_completed') as completed
        from events e where ${inRange}`),
  ]);
  res.json({ days, totals, daily, pages, referrers, devices, cities, clicks, funnel });
});

const visitorSelect = `select v.*,
  coalesce((select b.name from bookings b where b.visitor_id = v.id order by b.created_at desc limit 1),
           (select e.name from enquiries e where e.visitor_id = v.id order by e.created_at desc limit 1), '') as known_as
  from visitors v`;

adminRouter.get('/visitors', async (req, res) => {
  const live = req.query.live === '1' ? "where v.last_seen > now() - interval '2 minutes'" : '';
  res.json(await query(`${visitorSelect} ${live} order by v.last_seen desc limit 100`));
});
adminRouter.get('/visitors/:vid', async (req, res) => {
  const visitor = await one(`${visitorSelect} where v.id = $1`, [req.params.vid]);
  if (!visitor) throw new HttpError(404, 'Visitor not found.');
  const events = await query('select type, path, label, created_at from events where visitor_id = $1 order by created_at desc limit 200', [req.params.vid]);
  res.json({ visitor, events });
});

/* ---------- settings ---------- */
adminRouter.get('/settings', async (req, res) => {
  res.json({ site: await getSetting('site'), booking: await getSetting('booking'), blog: await getSetting('blog') });
});
adminRouter.put('/settings/:key', requireOwner, async (req, res) => {
  const { key } = req.params;
  if (!['site', 'booking', 'blog'].includes(key)) throw new HttpError(404, 'Unknown settings.');
  const current = await getSetting(key);
  const next = { ...current };
  for (const [k, v] of Object.entries(req.body || {})) {
    if (!(k in current)) continue;
    if (typeof current[k] === 'boolean') next[k] = v === true || v === 'true';
    else if (typeof current[k] === 'number') {
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0) throw bad(`${k} must be a number.`);
      next[k] = n;
    } else {
      const s = String(v ?? '').slice(0, 5000);
      if ((k.endsWith('_url') || ['instagram', 'facebook', 'linkedin', 'youtube'].includes(k)) && s && !/^(https?:\/\/|\/)/i.test(s)) throw bad(`${k} must start with https://`);
      next[k] = s;
    }
  }
  await query('update settings set value = $1 where key = $2', [JSON.stringify(next), key]);
  revalidateSite();
  res.json(next);
});

/* ---------- media ---------- */
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1 } });
adminRouter.get('/media', async (req, res) => res.json(await query('select * from media order by created_at desc limit 300')));
adminRouter.post('/media', upload.single('file'), async (req, res) => {
  if (!req.file) throw bad('Choose a photo to upload.');
  res.status(201).json(await saveImage(req.file.buffer, req.file.originalname, baseUrl(req)));
});
adminRouter.delete('/media/:id', async (req, res) => {
  await deleteMedia(id(req));
  res.json({ ok: true });
});
adminRouter.post('/media/import-old-site', requireOwner, async (req, res) => {
  const result = await importOldSitePhotos(baseUrl(req));
  revalidateSite();
  res.json(result);
});

/* ---------- blog ---------- */
adminRouter.post('/blog/generate', async (req, res) => res.status(201).json((await runAutoBlog({ force: true })).post));

/* ---------- generic content ---------- */
adminRouter.get('/schema', (req, res) => res.json(resources));

const resource = (req) => {
  const name = req.params.name;
  if (!Object.hasOwn(resources, name)) throw new HttpError(404, 'Unknown content type.');
  return { name, def: resources[name] };
};
const friendly = async (work) => {
  try {
    return await work();
  } catch (err) {
    if (err.code === '23505') throw bad('That already exists. Use a different name or URL name.');
    if (err.code === '23503') throw bad('A linked item no longer exists.');
    throw err;
  }
};
const stamp = (name, data, current) => {
  if (name !== 'posts') return data;
  const out = { ...data, updated_at: new Date().toISOString() };
  if (data.status === 'published' && !current?.published_at) out.published_at = new Date().toISOString();
  return out;
};

adminRouter.get('/content/:name', async (req, res) => {
  const { name, def } = resource(req);
  const order = def.order || (def.fields.some((f) => f.name === 'sort') ? 'sort, id' : 'id');
  res.json(await query(`select * from ${name} order by ${order}`));
});
adminRouter.post('/content/:name', async (req, res) => {
  const { name, def } = resource(req);
  const data = stamp(name, clean(def, req.body || {}));
  const row = await friendly(() => insert(name, data));
  revalidateSite();
  res.status(201).json(row);
});
adminRouter.put('/content/:name/:id', async (req, res) => {
  const { name, def } = resource(req);
  const current = await one(`select * from ${name} where id = $1`, [id(req)]);
  if (!current) throw new HttpError(404, 'Not found.');
  const data = stamp(name, clean(def, req.body || {}, { partial: true }), current);
  const row = await friendly(() => update(name, current.id, data));
  revalidateSite();
  res.json(row);
});
adminRouter.delete('/content/:name/:id', async (req, res) => {
  const { name } = resource(req);
  await query(`delete from ${name} where id = $1`, [id(req)]);
  revalidateSite();
  res.json({ ok: true });
});
