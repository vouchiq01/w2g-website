import { config } from './config.js';

// Tells the website to rebuild its cached pages so admin edits show up at once.
export function revalidateSite() {
  if (!config.revalidateSecret) return;
  fetch(`${config.frontendUrls[0]}/api/revalidate`, {
    method: 'POST',
    headers: { 'x-revalidate-secret': config.revalidateSecret },
    signal: AbortSignal.timeout(10000),
  }).catch((err) => console.warn('Revalidate failed:', err.message));
}
