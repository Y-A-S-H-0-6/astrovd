import type { Metadata } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://astrovd.com').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'Contact AstroVD • Varanasi Altar & Helpline',
  description:
    'Connect with AstroVD Sansthan in Varanasi. Inquire about Vedic appointments, order tracking, Shastric questions, and WhatsApp devotee assistance.',
  alternates: {
    canonical: `${SITE_URL}/contact`,
  },
  openGraph: {
    title: 'Contact AstroVD • Varanasi Altar & Devotee Helpline',
    description: 'Reach our Varanasi Ashram and support team for consultations and questions.',
    url: `${SITE_URL}/contact`,
    siteName: 'AstroVD',
  },
  other: {
    'geo.region': 'IN-UP',
    'geo.placename': 'Varanasi, Uttar Pradesh, India',
    'geo.position': '25.3176;82.9739',
    ICBM: '25.3176, 82.9739',
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
