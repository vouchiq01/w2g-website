'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

// Fades page sections in as they scroll into view, and draws a thin progress bar at the top.
export function ScrollFx() {
  const pathname = usePathname();
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.current?.style.setProperty('transform', `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`);
    };
    update();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    return () => { removeEventListener('scroll', update); removeEventListener('resize', update); };
  }, [pathname]);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const targets: HTMLElement[] = [];
    document.querySelectorAll<HTMLElement>('main > section:not(:first-of-type), main > div > section:not(:first-of-type)').forEach((section) => {
      const root = (section.querySelector(':scope > .wrap') as HTMLElement | null) ?? section;
      Array.from(root.children).forEach((child) => {
        const el = child as HTMLElement;
        const grid = getComputedStyle(el).display.includes('grid') && el.children.length > 1;
        if (grid && !el.classList.contains('card')) Array.from(el.children).forEach((c, i) => { (c as HTMLElement).style.setProperty('--d', `${Math.min(i, 6) * 90}ms`); targets.push(c as HTMLElement); });
        else targets.push(el);
      });
    });

    let pending = targets.filter((el) => el.getBoundingClientRect().top > innerHeight * 0.92);
    pending.forEach((el) => el.classList.add('reveal'));
    const all = [...pending];
    const timers: number[] = [];
    let frame = 0;
    // Reveal everything that is on screen or already scrolled past, so fast scrolling never leaves gaps.
    const check = () => {
      frame = 0;
      pending = pending.filter((el) => {
        if (el.getBoundingClientRect().top > innerHeight * 0.9) return true;
        el.classList.add('in');
        // Drop the helper classes afterwards so hover effects on the element are not slowed down.
        timers.push(window.setTimeout(() => { el.classList.remove('reveal', 'in'); el.style.removeProperty('--d'); }, 1800));
        return false;
      });
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(check); };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    const first = window.setTimeout(check, 60);
    return () => {
      removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame); clearTimeout(first); timers.forEach(clearTimeout);
      all.forEach((el) => el.classList.remove('reveal', 'in'));
    };
  }, [pathname]);

  return <div ref={bar} className="scroll-bar" aria-hidden />;
}
