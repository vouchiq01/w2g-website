import { revalidatePath } from 'next/cache';

export async function POST(req: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || req.headers.get('x-revalidate-secret') !== secret) return new Response('Not allowed', { status: 401 });
  revalidatePath('/', 'layout');
  return Response.json({ ok: true });
}
