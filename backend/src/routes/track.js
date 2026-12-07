// First-party, cookie-free analytics. No IP addresses are stored.
import { Router } from 'express';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { query, insert } from '../db.js';

export const trackRouter = Router();

const TYPES = new Set(['pageview', 'ping', 'click', 'booking_started']);
const BOTS = /bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|whatsapp/i;
const clip = (v, n) => String(v || '').slice(0, n);

export function parseAgent(ua = '') {
  const device = /ipad|tablet/i.test(ua) ? 'Tablet' : /mobi|android|iphone/i.test(ua) ? 'Mobile' : 'Desktop';
  const browser = /edg\//i.test(ua) ? 'Edge' : /opr\//i.test(ua) ? 'Opera' : /samsungbrowser/i.test(ua) ? 'Samsung'
    : /instagram/i.test(ua) ? 'Instagram' : /chrome|crios/i.test(ua) ? 'Chrome' : /firefox|fxios/i.test(ua) ? 'Firefox'
    : /safari/i.test(ua) ? 'Safari' : 'Other';
  const os = /android/i.test(ua) ? 'Android' : /iphone|ipad|ios/i.test(ua) ? 'iOS' : /windows/i.test(ua) ? 'Windows'
    : /mac os/i.test(ua) ? 'macOS' : /linux/i.test(ua) ? 'Linux' : 'Other';
  return { device, browser, os };
}

const limiter = rateLimit({
  windowMs: 60000,
  limit: 120,
  standardHeaders: false,
  legacyHeaders: false,
  // The website forwards hits from its own server, so key on the visitor rather than the address.
  keyGenerator: (req) => clip(req.body?.visitor_id, 64) || ipKeyGenerator(req.ip),
});

trackRouter.post('/track', limiter, async (req, res) => {
  const b = req.body || {};
  const visitor = clip(b.visitor_id, 64);
  const ua = clip(b.user_agent || req.headers['user-agent'], 400);
  if (!/^[\w-]{8,64}$/.test(visitor) || !TYPES.has(b.type) || BOTS.test(ua)) return res.status(204).end();

  const path = clip(b.path, 200) || '/';
  const { device, browser, os } = parseAgent(ua);
  const view = b.type === 'pageview' ? 1 : 0;
  await query(
    `insert into visitors (id, referrer, utm_source, utm_campaign, device, browser, os, country, city, current_path, pageviews)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     on conflict (id) do update set last_seen = now(), current_path = excluded.current_path,
       pageviews = visitors.pageviews + excluded.pageviews,
       country = case when excluded.country <> '' then excluded.country else visitors.country end,
       city = case when excluded.city <> '' then excluded.city else visitors.city end`,
    [visitor, clip(b.referrer, 300), clip(b.utm_source, 60), clip(b.utm_campaign, 60), device, browser, os,
      clip(b.country, 4), clip(b.city, 80), path, view],
  );
  if (b.type !== 'ping') {
    await insert('events', { visitor_id: visitor, session_id: clip(b.session_id, 64), type: b.type, path, label: clip(b.label, 120) });
  }
  res.status(204).end();
});
