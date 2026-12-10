import type { Metadata } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://astrovd.com').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'Divine Gallery • Sacred Vedic Rituals & Temple Consecrations',
  description:
    'Witness holy Shastric poojas, Ganga Aarti, Vedic yagyas, and Rudraksha consecrations performed by Dr. Pandit Vishal Dubey and revered Acharyas in Varanasi.',
  alternates: {
    canonical: `${SITE_URL}/gallery`,
  },
  openGraph: {
    title: 'Divine Gallery • Sacred Vedic Rituals in Varanasi | AstroVD',
    description: 'High-resolution moments of sacred rituals, yagyas, and Ganga Aarti.',
    url: `${SITE_URL}/gallery`,
    siteName: 'AstroVD',
  },
};

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
