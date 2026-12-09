import type { Metadata } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://astrovd.com').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'About Dr. Pandit Vishal Dubey • Vedic Jyotish Scholar | AstroVD',
  description:
    'Learn about Dr. Pandit Vishal Dubey, Ph.D. in Jyotish & Rog, offering authentic Vedic astrology consultations, Kundli analysis, and Shastric remedies at AstroVD.',
  alternates: {
    canonical: `${SITE_URL}/about`,
  },
  openGraph: {
    title: 'About Dr. Pandit Vishal Dubey • AstroVD',
    description:
      'Ph.D. in Jyotish & Rog with over 15 years of dedicated Shastric practice and spiritual guidance at AstroVD.',
    url: `${SITE_URL}/about`,
    siteName: 'AstroVD',
    type: 'profile',
    images: [{ url: '/homepage_orig.png', width: 1200, height: 630, alt: 'Dr. Pandit Vishal Dubey' }],
  },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
