import type { Metadata } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://astrovd.com').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'Consecrated Vedic Gemstones, Rudraksha & Talismans',
  description:
    'Shop 100% lab-certified natural gemstones, original Nepali Rudraksha malas, and energized yantras consecrated in Varanasi with authentic Prana Pratishtha rituals.',
  alternates: {
    canonical: `${SITE_URL}/products`,
  },
  openGraph: {
    title: 'Consecrated Vedic Gemstones & Rudraksha Store | AstroVD Varanasi',
    description:
      '100% lab-certified natural gemstones and energized Nepali Rudrakshas consecrated in Varanasi.',
    url: `${SITE_URL}/products`,
    siteName: 'AstroVD',
    type: 'website',
    images: [{ url: '/homepage_orig.png', width: 1200, height: 630, alt: 'AstroVD Sacred Products' }],
  },
  other: {
    'geo.region': 'IN-UP',
    'geo.placename': 'Varanasi, Uttar Pradesh, India',
    'geo.position': '25.3176;82.9739',
    ICBM: '25.3176, 82.9739',
  },
};

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
