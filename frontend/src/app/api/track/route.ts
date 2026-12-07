import { API_URL } from '@/lib/config';

// Forwards analytics hits to the backend, adding the approximate city Vercel knows.
export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 4000) return new Response(null, { status: 413 });
  try {
    const body = JSON.parse(raw);
    const header = (name: string) => decodeURIComponent(req.headers.get(name) || '');
    await fetch(`${API_URL}/api/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...body,
        user_agent: req.headers.get('user-agent') || '',
        country: header('x-vercel-ip-country'),
        city: header('x-vercel-ip-city'),
      }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    // Analytics must never break the page.
  }
  return new Response(null, { status: 204 });
}
