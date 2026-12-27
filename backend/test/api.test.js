import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.DATA_DIR = 'memory';
process.env.DATABASE_URL = '';
process.env.ADMIN_EMAIL = 'owner@w2g.test';
process.env.ADMIN_PASSWORD = 'test-password-1';
process.env.CRON_SECRET = 'cron-test';
process.env.REVALIDATE_SECRET = '';
process.env.OPENAI_API_KEY = '';

const { initDb, closeDb } = await import('../src/db.js');
const { seedIfEmpty, ensureAdmin } = await import('../src/seed.js');
const { createApp } = await import('../src/app.js');
const { addDays, addMonths, todayIST } = await import('../src/util.js');
const { tooSimilar } = await import('../src/blog.js');

let server;
let base;
let token;
let site;

async function call(path, { method = 'GET', body, auth, headers = {} } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body && JSON.stringify(body),
  });
  const type = res.headers.get('content-type') || '';
  return { status: res.status, data: type.includes('json') ? await res.json() : await res.text() };
}

before(async () => {
  await initDb();
  await seedIfEmpty();
  await ensureAdmin();
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  site = (await call('/api/site')).data;
  token = (await call('/api/admin/login', { method: 'POST', body: { email: 'owner@w2g.test', password: 'test-password-1' } })).data.token;
});

after(async () => {
  server.close();
  await closeDb();
});

const plan = (slug) => site.plans.find((p) => p.slug === slug);
const centre = (slug) => site.locations.find((l) => l.slug === slug);
const tomorrow = () => addDays(todayIST(), 1);

test('month arithmetic clamps to the end of short months', () => {
  assert.equal(addMonths('2027-01-31', 1), '2027-02-28');
  assert.equal(addMonths('2027-12-15', 1), '2028-01-15');
});

test('public site data hides internal fields', () => {
  assert.equal(site.locations.length, 2);
  assert.equal(plan('day-pass').price, 99);
  assert.equal('price_confirmed' in plan('day-pass'), false);
  assert.equal(site.blog, undefined);
});

test('day pass quote is priced by the server', async () => {
  const { data } = await call('/api/quote', {
    method: 'POST',
    body: { plan_id: plan('day-pass').id, location_id: centre('kasturi-nagar-ambika-corner').id, start_date: tomorrow(), seats: 3, quantity: 2, amount: 1 },
  });
  assert.equal(data.amount, 99 * 3 * 2);
  assert.equal(data.available, true);
});

test('rejects past dates and plans from another brand', async () => {
  const past = await call('/api/quote', { method: 'POST', body: { plan_id: plan('day-pass').id, location_id: centre('kasturi-nagar-ambika-corner').id, start_date: '2020-01-01' } });
  assert.equal(past.status, 400);
  const wrong = await call('/api/quote', { method: 'POST', body: { plan_id: plan('platinum-hot-desk').id, location_id: centre('kasturi-nagar-ambika-corner').id, start_date: tomorrow() } });
  assert.match(wrong.data.error, /not offered/);
});

test('a meeting room cannot be double booked', async () => {
  const body = { plan_id: plan('gold-meeting-room').id, location_id: centre('kasturi-nagar-ambika-corner').id, start_date: tomorrow(), start_time: '10:00', quantity: 2, name: 'Asha', phone: '9876543210' };
  const results = await Promise.all([
    call('/api/bookings', { method: 'POST', body }),
    call('/api/bookings', { method: 'POST', body: { ...body, start_time: '11:00' } }),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  const later = await call('/api/bookings', { method: 'POST', body: { ...body, start_time: '14:00' } });
  assert.equal(later.status, 201);
});

test('seat capacity is shared between day passes and hot desks', async () => {
  const location_id = centre('kasturi-nagar-ambika-corner').id; // 20 open seats
  const date = addDays(todayIST(), 10);
  const first = await call('/api/bookings', { method: 'POST', body: { plan_id: plan('gold-hot-desk').id, location_id, start_date: date, seats: 19, name: 'Team', phone: '9876500000' } });
  assert.equal(first.status, 201);
  const full = await call('/api/bookings', { method: 'POST', body: { plan_id: plan('day-pass').id, location_id, start_date: addDays(date, 3), seats: 2, name: 'Ravi', phone: '9876500001' } });
  assert.equal(full.status, 409);
  const fits = await call('/api/bookings', { method: 'POST', body: { plan_id: plan('day-pass').id, location_id, start_date: addDays(date, 3), seats: 1, name: 'Ravi', phone: '9876500001' } });
  assert.equal(fits.status, 201);
});

test('customer can look up and cancel only with the matching phone', async () => {
  const made = await call('/api/bookings', { method: 'POST', body: { plan_id: plan('day-pass').id, location_id: centre('kasturi-nagar-ms-plaza').id, start_date: addDays(todayIST(), 5), name: 'Meera', phone: '+91 98765 11111' } });
  const { reference } = made.data;
  assert.equal((await call('/api/bookings/lookup', { method: 'POST', body: { reference, phone: '9000000000' } })).status, 404);
  const cancelled = await call('/api/bookings/cancel', { method: 'POST', body: { reference, phone: '9876511111' } });
  assert.equal(cancelled.data.status, 'cancelled');
});

test('offer codes apply only when valid', async () => {
  const body = { plan_id: plan('gold-dedicated-desk').id, location_id: centre('kasturi-nagar-ambika-corner').id, start_date: tomorrow(), offer_code: 'w2gstart' };
  assert.match((await call('/api/quote', { method: 'POST', body })).data.offer_error, /not valid/);
  const offers = (await call('/api/admin/content/offers', { auth: true })).data;
  await call(`/api/admin/content/offers/${offers.find((o) => o.code === 'W2GSTART').id}`, { method: 'PUT', auth: true, body: { active: true } });
  assert.equal((await call('/api/quote', { method: 'POST', body })).data.discount, 550);
});

test('admin routes need a token', async () => {
  assert.equal((await call('/api/admin/bookings')).status, 401);
  assert.equal((await call('/api/admin/content/admins', { auth: true })).status, 404);
});

test('admin dashboard, analytics and CSV export work', async () => {
  await call('/api/track', { method: 'POST', body: { visitor_id: 'visitor-test-1', session_id: 's1', type: 'pageview', path: '/pricing', user_agent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/130', referrer: 'https://www.google.com/' } });
  const dashboard = await call('/api/admin/dashboard', { auth: true });
  assert.equal(dashboard.status, 200);
  assert.ok(dashboard.data.counts.pending > 0);
  const analytics = await call('/api/admin/analytics?days=7', { auth: true });
  assert.equal(analytics.data.referrers[0].label, 'google.com');
  assert.equal(analytics.data.daily.length, 7);
  assert.equal((await call('/api/admin/visitors?live=1', { auth: true })).data.length, 1);
  await call('/api/admin/bookings', { method: 'POST', auth: true, body: { plan_id: plan('day-pass').id, location_id: centre('kasturi-nagar-ambika-corner').id, start_date: tomorrow(), name: '=HYPERLINK("x")', phone: '9876522222' } });
  const csv = await call('/api/admin/bookings.csv', { auth: true });
  assert.ok(csv.data.includes(`"'=HYPERLINK`));
});

test('content can be created, edited and validated', async () => {
  const bad = await call('/api/admin/content/gallery', { method: 'POST', auth: true, body: { image_url: 'javascript:alert(1)' } });
  assert.equal(bad.status, 400);
  const post = await call('/api/admin/content/posts', { method: 'POST', auth: true, body: { title: 'Hello World', content: 'Body', status: 'published', tags: 'a\nb' } });
  assert.equal(post.data.slug, 'hello-world');
  assert.ok(post.data.published_at);
  assert.equal((await call('/api/posts/hello-world')).status, 200);
});

test('cron endpoint needs the secret and skips without an API key', async () => {
  assert.equal((await call('/api/cron/blog', { method: 'POST' })).status, 401);
  const ok = await call('/api/cron/blog', { method: 'POST', headers: { 'x-cron-secret': 'cron-test' } });
  assert.equal(ok.data.skipped, 'no api key');
});

test('near-duplicate blog titles are detected', () => {
  assert.equal(tooSimilar('How to choose a coworking space in Bengaluru', ['How to Choose a Coworking Space in Bengaluru']), true);
  assert.equal(tooSimilar('Virtual office basics for small companies', ['How to choose a coworking space in Bengaluru']), false);
});

test('day pass availability counts down as seats are booked', async () => {
  const date = addDays(todayIST(), 9);
  const centreId = centre('kasturi-nagar-ambika-corner').id;
  const read = async () => (await call(`/api/availability/day-pass?date=${date}`)).data;

  const before = await read();
  assert.equal(before.plan_id, plan('day-pass').id);
  assert.equal(before.centres.length, 2);
  const start = before.centres.find((c) => c.location_id === centreId);
  assert.equal(start.left, start.total);

  const booked = await call('/api/bookings', {
    method: 'POST',
    body: { plan_id: before.plan_id, location_id: centreId, start_date: date, seats: 3, name: 'Seat Counter', phone: '9876500000' },
  });
  assert.equal(booked.status, 201);
  assert.equal((await read()).centres.find((c) => c.location_id === centreId).left, start.total - 3);

  const past = (await call('/api/availability/day-pass?date=2020-01-01')).data;
  assert.equal(past.centres.length, 0);
  assert.ok(past.message);
});
