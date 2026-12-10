import type { Metadata } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://astrovd.com').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'Book 1-on-1 Vedic Astrology Consultation Online',
  description:
    'Reserve your personal live Google Meet consultation with Dr. Pandit Vishal Dubey. Select auspicious slots, input birth details, and receive Shastric guidance.',
  alternates: {
    canonical: `${SITE_URL}/appointment`,
  },
  openGraph: {
    title: 'Book 1-on-1 Vedic Consultation Online | AstroVD',
    description: 'Direct private video consultations with Dr. Pandit Vishal Dubey from Varanasi.',
    url: `${SITE_URL}/appointment`,
    siteName: 'AstroVD',
  },
  other: {
    'geo.region': 'IN-UP',
    'geo.placename': 'Varanasi, Uttar Pradesh, India',
    'geo.position': '25.3176;82.9739',
    ICBM: '25.3176, 82.9739',
  },
};

export default function AppointmentLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
