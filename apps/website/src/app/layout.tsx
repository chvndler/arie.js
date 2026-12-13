import { pageMetadata } from './metadata';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { siteDescription as description } from '@/components/site';
import '@fontsource/archivo-black/latin-400.css';
import '@ui-sdk/core/layer.css';
import '@/components/glaze/styles.css';
import { GlazePortalProvider } from '@/lib/glaze/portal';
import './typography.css';
import './globals.css';
import './artwork.css';

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? 'https://arie.chxn.ch'
  ),
  ...pageMetadata('/', 'arie.js — Interactive motion for React', description),
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/favicon.svg',
    apple: '/static/favicon/apple-touch-icon.png',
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
