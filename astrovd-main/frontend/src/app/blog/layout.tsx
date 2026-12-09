import type { Metadata } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://astrovd.com').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'Vedic Wisdom Blog • Horoscopes, Planetary Transits & Remedies',
  description:
    'Read insightful Shastric articles on planetary Gochar 2026, Kundli analysis, Prana Pratishtha rituals, Rudraksha science, and astrological guidance by Vedic scholars.',
  alternates: {
    canonical: `${SITE_URL}/blog`,
  },
  openGraph: {
    title: 'Vedic Wisdom Blog • AstroVD Varanasi',
    description: 'Ancient Shastric wisdom, planetary transits, and remedial Vedic guidance.',
    url: `${SITE_URL}/blog`,
    siteName: 'AstroVD',
  },
};

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
