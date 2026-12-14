'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu } from 'lucide-react';
import { admin, getToken, setToken } from '@/lib/admin';
import { Logo } from '@/components/Logo';

type User = { id: number; email: string; name: string; role: 'owner' | 'staff' };
const UserContext = createContext<User | null>(null);
export const useUser = () => useContext(UserContext);

const NAV: [string, [string, string][]][] = [
  ['Daily work', [['/admin', 'Dashboard'], ['/admin/bookings', 'Bookings'], ['/admin/enquiries', 'Enquiries'], ['/admin/analytics', 'Visitors & analytics']]],
  ['Business', [['/admin/content/plans', 'Plans & rates'], ['/admin/content/offers', 'Offers'], ['/admin/content/brands', 'Brands'], ['/admin/content/locations', 'Centres'], ['/admin/content/inventory', 'Seat capacity']]],
  ['Website', [['/admin/settings', 'Site settings'], ['/admin/content/gallery', 'Gallery photos'], ['/admin/media', 'Uploads'], ['/admin/content/pages', 'Service & legal pages'], ['/admin/content/amenities', 'Amenities'], ['/admin/content/testimonials', 'Testimonials'], ['/admin/content/clients', 'Client logos'], ['/admin/content/faqs', 'FAQs']]],
  ['Blog', [['/admin/content/posts', 'Blog posts'], ['/admin/content/blog_topics', 'Topic queue']]],
  ['Account', [['/admin/account', 'Password & team']]],
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const isLogin = pathname === '/admin/login';

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (isLogin) { setUser(null); return; }
    if (!getToken()) { router.replace('/admin/login'); return; }
    admin.get<User>('/me').then(setUser).catch((err) => setError(err.message));
  }, [isLogin, router]);

  if (isLogin) return <>{children}</>;
  if (!user) return <p className="grid min-h-dvh place-items-center p-6 text-center text-muted">{error || 'Loading…'}</p>;

  return (
    <UserContext.Provider value={user}>
      <div className="min-h-dvh lg:grid lg:grid-cols-[240px_1fr]">
        <div className="flex items-center justify-between border-b border-ink/10 bg-white p-3 lg:hidden">
          <Logo />
          <button type="button" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open} className="p-2"><Menu /></button>
        </div>
        <aside className={`${open ? 'block' : 'hidden'} border-r border-ink/10 bg-white p-4 lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto`}>
          <div className="mb-6 hidden lg:block"><Logo /></div>
          {NAV.map(([group, links]) => (
            <nav key={group} className="mb-4" aria-label={group}>
              <p className="mb-1 px-3 text-[11px] font-medium uppercase tracking-wider text-muted">{group}</p>
              {links.map(([href, label]) => (
                <Link key={href} href={href} className={`block rounded-lg px-3 py-1.5 text-sm font-semibold ${pathname === href ? 'bg-ink text-white' : 'hover:bg-mist'}`}>{label}</Link>
              ))}
            </nav>
          ))}
          <div className="border-t border-ink/10 pt-3 text-xs text-muted">
            <p className="truncate px-3">{user.email} · {user.role}</p>
            <Link href="/" target="_blank" className="mt-2 block px-3 font-medium text-ink">View website ↗</Link>
            <button type="button" className="mt-2 px-3 font-medium text-rose-600" onClick={() => { setToken(''); router.replace('/admin/login'); }}>Sign out</button>
          </div>
        </aside>
        <main className="min-w-0 p-4 sm:p-8">{children}</main>
      </div>
    </UserContext.Provider>
  );
}
