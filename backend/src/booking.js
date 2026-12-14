import crypto from 'node:crypto';
import { query, one, tx, insert } from './db.js';
import { HttpError, bad, todayIST, nowTimeIST, isDate, addDays, addMonths } from './util.js';

// Which physical capacity each plan type draws from. null = unlimited.
export const POOL_FOR_KIND = {
  day_pass: 'flex',
  hot_desk: 'flex',
  dedicated_desk: 'dedicated',
  private_cabin: 'cabin',
  manager_cabin: 'manager',
  meeting_room: 'meeting',
  virtual_office: null,
  managed_office: null,
};
const PER_SEAT = new Set(['day_pass', 'hot_desk', 'dedicated_desk', 'private_cabin']);
const MAX_QUANTITY = { day: 30, hour: 12, month: 12, year: 3 };
const HOLDING = ['pending', 'confirmed', 'completed'];

export const getSetting = async (key) => (await one('select value from settings where key = $1', [key]))?.value || {};

const toMinutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const toTime = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// Validates a request and works out dates and price. The client never supplies amounts.
export async function buildQuote(input, { admin = false } = {}) {
  const plan = await one('select * from plans where id = $1 and active', [input.plan_id]);
  if (!plan) throw bad('That plan is not available.');
  if (plan.billing_unit === 'quote') throw bad('This plan is priced on request. Please send an enquiry.');
  const location = await one('select * from locations where id = $1 and active', [input.location_id]);
  if (!location) throw bad('Please choose a centre.');
  if (plan.brand_id && plan.brand_id !== location.brand_id) throw bad('That plan is not offered at this centre.');

  const settings = await getSetting('booking');
  const open = settings.open_time || '09:00';
  const close = settings.close_time || '21:00';
  const unit = plan.billing_unit;
  const start = String(input.start_date || '');
  const today = todayIST();
  if (!isDate(start)) throw bad('Please choose a date.');
  if (!admin && start < today) throw bad('That date has already passed.');
  if (!admin && start > addDays(today, Number(settings.max_days_ahead) || 120)) throw bad('That date is too far ahead.');

  const closed = String(settings.closed_weekdays || '').toLowerCase().split(',').map((s) => s.trim().slice(0, 3)).filter(Boolean);
  const weekday = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date(`${start}T00:00:00Z`).getUTCDay()];
  if (!admin && closed.includes(weekday)) throw bad('We are closed on that day. Please pick another date.');

  const quantity = Number(input.quantity || 1);
  const seats = Number(input.seats || 1);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY[unit]) throw bad(`Duration must be between 1 and ${MAX_QUANTITY[unit]}.`);
  if (!Number.isInteger(seats) || seats < 1 || seats > 100) throw bad('Please enter a valid number of people.');

  let end = start;
  let startTime = '';
  let endTime = '';
  if (unit === 'day') end = addDays(start, quantity - 1);
  if (unit === 'month') end = addDays(addMonths(start, quantity), -1);
  if (unit === 'year') end = addDays(addMonths(start, quantity * 12), -1);
  if (unit === 'hour') {
    startTime = String(input.start_time || '');
    if (!/^([01]\d|2[0-3]):(00|30)$/.test(startTime)) throw bad('Please choose a start time.');
    const from = toMinutes(startTime);
    const to = from + quantity * 60;
    if (from < toMinutes(open) || to > toMinutes(close)) throw bad(`Meeting rooms can be booked between ${open} and ${close}.`);
    if (!admin && start === today && startTime <= nowTimeIST()) throw bad('That time has already passed.');
    endTime = toTime(to);
  }
  if (unit === 'day' && !admin && start === today && nowTimeIST() >= close) throw bad('We have closed for today. Please pick another date.');

  const unitPrice = Number(plan.price);
  const subtotal = unitPrice * quantity * (PER_SEAT.has(plan.kind) ? seats : 1);

  const { offer, discount, error } = await findOffer(plan.kind, subtotal, input.offer_code);
  const taxPercent = Number(settings.tax_percent) || 0;
  const tax = Math.round((subtotal - discount) * taxPercent) / 100;

  return {
    plan, location,
    quote: {
      plan_id: plan.id, location_id: location.id, plan_name: plan.name, kind: plan.kind,
      pool: POOL_FOR_KIND[plan.kind] || '', billing_unit: unit,
      start_date: start, end_date: end, start_time: startTime, end_time: endTime,
      seats, quantity, unit_price: unitPrice, subtotal, discount, tax,
      amount: Math.round((subtotal - discount + tax) * 100) / 100,
      offer_code: offer?.code || '', offer_title: offer?.title || '', offer_error: error,
    },
  };
}

async function findOffer(kind, subtotal, rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  const today = todayIST();
  const offers = await query(
    `select * from offers where active and discount_type <> 'none' and (kind = '' or kind = $1)
     and (valid_from is null or valid_from <= $2) and (valid_to is null or valid_to >= $2)`,
    [kind, today],
  );
  const value = (o) => Math.min(subtotal, Math.round(o.discount_type === 'percent' ? (subtotal * o.discount_value) / 100 : Number(o.discount_value)));
  // Offers without a code apply automatically; coded offers need the code. Best single one wins.
  const eligible = offers.filter((o) => !o.code || o.code.toUpperCase() === code);
  const best = eligible.sort((a, b) => value(b) - value(a))[0];
  const codeMatched = code && offers.some((o) => o.code.toUpperCase() === code);
  return {
    offer: best || null,
    discount: best ? value(best) : 0,
    error: code && !codeMatched ? 'That offer code is not valid for this plan.' : '',
  };
}

// Seats (or rooms) left for the requested slot. Infinity-like null means no limit.
export async function remaining(quote, q = query, excludeId = 0) {
  if (!quote.pool) return null;
  const [inv] = await q('select units from inventory where location_id = $1 and pool = $2', [quote.location_id, quote.pool]);
  const units = inv?.units || 0;
  const rows = await q(
    `select start_date, end_date, start_time, end_time, seats from bookings
     where location_id = $1 and pool = $2 and status = any($3) and start_date <= $4 and end_date >= $5 and id <> $6`,
    [quote.location_id, quote.pool, HOLDING, quote.end_date, quote.start_date, excludeId],
  );
  const size = (r) => (quote.pool === 'meeting' || quote.pool === 'manager' ? 1 : r.seats);

  if (quote.billing_unit === 'hour') {
    // Peak simultaneous rooms in use, sampled at each half hour of the request.
    let peak = 0;
    for (let m = toMinutes(quote.start_time); m < toMinutes(quote.end_time); m += 30) {
      const used = rows.filter((r) => toMinutes(r.start_time) <= m && m < toMinutes(r.end_time)).length;
      peak = Math.max(peak, used);
    }
    return Math.max(0, units - peak);
  }

  // Peak daily usage: only the request start and other bookings' starts can raise it.
  const points = new Set([quote.start_date, ...rows.map((r) => r.start_date).filter((d) => d > quote.start_date)]);
  let peak = 0;
  for (const day of points) {
    const used = rows.filter((r) => r.start_date <= day && r.end_date >= day).reduce((sum, r) => sum + size(r), 0);
    peak = Math.max(peak, used);
  }
  return Math.max(0, units - peak);
}

export const needed = (quote) => (quote.pool === 'meeting' || quote.pool === 'manager' ? 1 : quote.seats);

// Day pass seats left at every centre on one date, for the booking box on the home page.
export async function dayPassAvailability(date) {
  const plan = await one("select * from plans where kind = 'day_pass' and active order by sort, id limit 1");
  const today = todayIST();
  if (!plan) return { date, today, plan_id: null, message: '', centres: [] };
  const locations = await query('select id, brand_id from locations where active order by sort, id');
  const centres = [];
  let message = '';
  for (const location of locations) {
    if (plan.brand_id && plan.brand_id !== location.brand_id) continue;
    try {
      const { quote } = await buildQuote({ plan_id: plan.id, location_id: location.id, start_date: date });
      const inventory = await one('select units from inventory where location_id = $1 and pool = $2', [location.id, quote.pool]);
      centres.push({ location_id: location.id, total: inventory?.units || 0, left: await remaining(quote) });
    } catch (err) {
      if (!(err instanceof HttpError)) throw err;
      message = err.message; // closed that day, past date and so on
    }
  }
  return { date, today, plan_id: plan.id, message, centres };
}

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const reference = () => `W2G-${[...crypto.randomBytes(6)].map((b) => ALPHABET[b % ALPHABET.length]).join('')}`;

export async function createBooking(input, { admin = false } = {}) {
  const { quote } = await buildQuote(input, { admin });
  if (!admin && quote.offer_error) throw bad(quote.offer_error);
  const settings = await getSetting('booking');
  const { subtotal, offer_title, offer_error, ...columns } = quote;

  return tx(async (q) => {
    // Serialise bookings for the same centre and pool so two people cannot take the last seat.
    await q('select pg_advisory_xact_lock($1, hashtext($2))', [quote.location_id, quote.pool || 'none']);
    const left = await remaining(quote, q);
    if (left !== null && left < needed(quote)) {
      throw new HttpError(409, left === 0 ? 'Sorry, that slot is fully booked.' : `Only ${left} seat(s) left for those dates.`);
    }
    return insert('bookings', {
      ...columns,
      reference: reference(),
      name: input.name,
      email: input.email || '',
      phone: input.phone,
      company: input.company || '',
      notes: input.notes || '',
      visitor_id: input.visitor_id || '',
      source: admin ? 'admin' : 'website',
      status: admin ? input.status || 'confirmed' : settings.auto_confirm ? 'confirmed' : 'pending',
      payment_status: (admin && input.payment_status) || 'unpaid',
      payment_method: (admin && input.payment_method) || '',
    }, q);
  });
}
