import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/inter/index.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/archivo-black/latin-400.css';
import '@ui-sdk/core/layer.css';
import '@/components/glaze/styles.css';
import { GlazePortalProvider } from '@/lib/glaze/portal';
import './globals.css';
import './artwork.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://arie.chvndler.ch';
const title = 'arie.js — Pointer and scroll motion for React';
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
    siteName: 'arie.js',
    images: [{ url: '/static/img/og.jpg', width: 1200, height: 630 }],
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
  themeColor: '#fbfbfa',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="glaze">
        <GlazePortalProvider>{children}</GlazePortalProvider>
      </body>
    </html>
  );
}
