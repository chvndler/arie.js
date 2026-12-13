import type { Metadata } from 'next';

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
}
