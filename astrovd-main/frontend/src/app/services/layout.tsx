import type { Metadata } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://astrovd.com').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'Sacred Vedic Astrology Services & Pooja Rituals',
  description:
    'Explore authentic Shastric Vedic astrology consultations, Janam Kundli Milan, dosha remedies, and online pooja rituals conducted live by Dr. Pandit Vishal Dubey in Varanasi.',
  alternates: {
    canonical: `${SITE_URL}/services`,
  },
  openGraph: {
    title: 'Sacred Vedic Services & Pooja Rituals | AstroVD Varanasi',
    description:
      'Explore authentic Shastric Vedic astrology consultations, Janam Kundli Milan, and online pooja rituals.',
    url: `${SITE_URL}/services`,
    siteName: 'AstroVD',
    type: 'website',
    images: [{ url: '/homepage_orig.png', width: 1200, height: 630, alt: 'AstroVD Sacred Services' }],
  },
  other: {
    'geo.region': 'IN-UP',
    'geo.placename': 'Varanasi, Uttar Pradesh, India',
    'geo.position': '25.3176;82.9739',
    ICBM: '25.3176, 82.9739',
  },
};

export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
