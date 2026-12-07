'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { track } from '@/lib/client';

export function Tracker() {
  const pathname = usePathname();

  useEffect(() => { track('pageview'); }, [pathname]);

  useEffect(() => {
    // Heartbeat so the admin can see who is on the site right now.
    const timer = setInterval(() => { if (document.visibilityState === 'visible') track('ping'); }, 45000);
    const onClick = (event: MouseEvent) => {
      const el = (event.target as HTMLElement).closest<HTMLElement>('a, button, summary');
      if (!el) return;
      // Only button and link labels are recorded, never anything typed into a form.
      const label = el.dataset.track || el.getAttribute('aria-label') || el.textContent?.trim().replace(/\s+/g, ' ');
      if (label) track('click', label.slice(0, 80));
    };
    document.addEventListener('click', onClick, true);
    return () => {
      clearInterval(timer);
      document.removeEventListener('click', onClick, true);
    };
  }, []);

  return null;
}
