'use client';
import { API_URL } from './config';

export async function api<T = any>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, body === undefined ? undefined : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Could not reach the booking server. Please try again, or call us.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data as T;
}

const randomId = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`);

function stored(storage: 'localStorage' | 'sessionStorage', key: string) {
  try {
    let value = window[storage].getItem(key);
    if (!value) window[storage].setItem(key, (value = randomId()));
    return value;
  } catch {
    return '';
  }
}

export const visitorId = () => stored('localStorage', 'w2g_vid');

export function track(type: 'pageview' | 'ping' | 'click' | 'booking_started', label = '') {
  if (navigator.doNotTrack === '1') return;
  const visitor_id = visitorId();
  if (!visitor_id) return;
  const params = new URLSearchParams(location.search);
  fetch('/api/track', {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type, label, visitor_id,
      session_id: stored('sessionStorage', 'w2g_sid'),
      path: location.pathname,
      referrer: document.referrer.startsWith(location.origin) ? '' : document.referrer,
      utm_source: params.get('utm_source') || '',
      utm_campaign: params.get('utm_campaign') || '',
    }),
  }).catch(() => {});
}
