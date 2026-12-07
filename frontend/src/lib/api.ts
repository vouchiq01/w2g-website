import 'server-only';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { API_URL } from './config';
import fallback from './fallback.json';
import type { Site, Post, PostSummary } from './types';

const building = process.env.NEXT_PHASE === 'phase-production-build';

// Pages are cached and refreshed in the background. If the API is down at runtime
// we throw, which keeps the last good page online. Only a first build may use the
// bundled starter content.
async function get<T>(path: string, ifBuilding: T): Promise<T> {
  try {
    const res = await fetch(`${API_URL}${path}`, { next: { revalidate: 120 }, signal: AbortSignal.timeout(60000) });
    if (res.status === 404) return null as T;
    if (!res.ok) throw new Error(`API ${res.status} for ${path}`);
    return (await res.json()) as T;
  } catch (err) {
    if (building) {
      console.warn(`Using starter content for ${path}: ${(err as Error).message}`);
      return ifBuilding;
    }
    throw err;
  }
}

export const getSite = cache(() => get<Site>('/api/site', fallback as unknown as Site));
export const getPosts = cache(() => get<PostSummary[]>('/api/posts', []));

export async function getPost(slug: string) {
  const post = await get<Post | null>(`/api/posts/${encodeURIComponent(slug)}`, null);
  if (!post) notFound();
  return post;
}
