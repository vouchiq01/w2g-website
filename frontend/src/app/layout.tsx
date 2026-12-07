import type { Metadata, Viewport } from 'next';
import { Fraunces, Manrope } from 'next/font/google';
import { SITE_URL } from '@/lib/config';
import './globals.css';

const body = Manrope({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
const heading = Fraunces({ subsets: ['latin'], variable: '--font-heading', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: 'Work2Gather',
};
export const viewport: Viewport = { themeColor: '#17111f' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${body.variable} ${heading.variable}`} data-scroll-behavior="smooth">
      <body className="font-sans">{children}</body>
    </html>
  );
}
