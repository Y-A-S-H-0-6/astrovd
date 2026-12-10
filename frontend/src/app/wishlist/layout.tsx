import type { Metadata } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://astrovd.com').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'Your Sacred Wishlist • Consecrated Spiritual Store',
  description:
    'View your curated wishlist of authentic lab-certified Vedic gemstones, sacred Rudraksha beads, energized Yantras, and spiritual talismans on AstroVD.',
  alternates: {
    canonical: `${SITE_URL}/wishlist`,
  },
  openGraph: {
    title: 'Your Sacred Wishlist | AstroVD Consecrated Spiritual Store',
    description:
      'Curated collection of blessed gemstones and sacred Vedic talismans energized in Varanasi.',
    url: `${SITE_URL}/wishlist`,
    siteName: 'AstroVD',
    locale: 'en_IN',
    type: 'website',
  },
  other: {
    'geo.region': 'IN-UP',
    'geo.placename': 'Varanasi, Uttar Pradesh, India',
    'geo.position': '25.3176;82.9739',
    ICBM: '25.3176, 82.9739',
  },
};

export default function WishlistLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
