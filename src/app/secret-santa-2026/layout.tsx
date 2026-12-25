import type { Metadata, Viewport } from 'next';
import { Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import React from 'react';
import '../christmas/christmas.css';

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-playfair',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const OG_IMAGE_URL = 'https://daoz360.ai/assets/secret-santa-2026-og.jpg';
const PAGE_URL = 'https://daoz360.ai/secret-santa-2026';
const TITLE = 'Secret Santa 2026 — Join the Celebration';
const DESCRIPTION =
  'Different Cities. Wonderful People. One Festive Surprise. Register or sign in for the Secret Santa 2026 gift exchange.';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#123D32',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://daoz360.ai'),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: 'Secret Santa 2026',
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    type: 'website',
    siteName: 'Secret Santa 2026',
    url: PAGE_URL,
    title: TITLE,
    description: DESCRIPTION,
    locale: 'en_US',
    images: [
      {
        url: OG_IMAGE_URL,
        secureUrl: OG_IMAGE_URL,
        type: 'image/jpeg',
        width: 1200,
        height: 630,
        alt: 'Secret Santa 2026 — Different Cities. Wonderful People. One Festive Surprise.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE_URL],
  },
};

export default function SecretSanta2026Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`xmas-root ${playfair.variable} ${jakarta.variable}`}>
      {children}
    </div>
  );
}
