import type { Metadata } from 'next';

const socialImage = {
  url: '/static/img/og-motion-echo.png',
  width: 1200,
  height: 630,
  alt: 'Arie wordmark with lime, blue and peach echoes on black',
};

export function pageMetadata(
  path: string,
  title: string,
  description: string
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: 'arie.js',
      images: [socialImage],
      locale: 'en-US',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      creator: '@chvndler',
      images: [socialImage],
    },
  };
}
