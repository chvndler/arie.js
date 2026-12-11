import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { lateral, lateralExtended, rounded } from './fonts';
import './globals.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://arie.chvndler.ch';
const title = 'ARIE® — spatial input for motion design';
const description =
  'A single requestAnimationFrame signal bus for pointer, scroll and element targets, with springs, parallax, magnetics and scroll scrubbing for React.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/favicon.svg',
    apple: '/static/favicon/apple-touch-icon.png',
  },
  openGraph: {
    title,
    description,
    url: siteUrl,
    siteName: 'ARIE®',
    images: [{ url: '/static/img/og.jpg', width: 1800, height: 945 }],
    locale: 'en-US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    creator: '@chvndler',
    images: ['/static/img/og.jpg'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0b0b0c',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${lateral.variable} ${lateralExtended.variable} ${rounded.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
