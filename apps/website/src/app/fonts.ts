import localFont from 'next/font/local';

export const lateralExtended = localFont({
  src: [
    {
      path: '../../public/fonts/lateral/LateralExt-Regular.woff2',
      weight: '400',
    },
    {
      path: '../../public/fonts/lateral/LateralExt-Medium.woff2',
      weight: '500',
    },
    { path: '../../public/fonts/lateral/LateralExt-Bold.woff2', weight: '700' },
    {
      path: '../../public/fonts/lateral/LateralExt-ExtraBold.woff2',
      weight: '800',
    },
  ],
  variable: '--font-display',
  display: 'swap',
});

export const lateral = localFont({
  src: [
    {
      path: '../../public/fonts/lateral/LateralStandard-Regular.woff2',
      weight: '400',
    },
    {
      path: '../../public/fonts/lateral/LateralStandard-Medium.woff2',
      weight: '500',
    },
    {
      path: '../../public/fonts/lateral/LateralStandard-Bold.woff2',
      weight: '700',
    },
  ],
  variable: '--font-body',
  display: 'swap',
});

export const rounded = localFont({
  src: [
    {
      path: '../../public/fonts/helvetica-rounded/HelveticaRounded-Bold.woff2',
      weight: '700',
    },
    {
      path: '../../public/fonts/helvetica-rounded/HelveticaRounded-Black.woff2',
      weight: '900',
    },
  ],
  variable: '--font-rounded',
  display: 'swap',
});
